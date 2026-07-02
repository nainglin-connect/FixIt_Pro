import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseKey) {
  console.error("CRITICAL: Supabase environment variables are missing!");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Request logging
  app.use((req, res, next) => {
    if (!req.url.startsWith('/@vite') && !req.url.startsWith('/src')) {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    }
    next();
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // API Routes MUST come before Vite middleware
  app.get("/api/settings", async (req, res) => {
    try {
      const { data, error } = await supabase.from("settings").select("*");
      if (error) throw error;
      const settingsObj = data.reduce((acc: any, curr: any) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});
      res.json(settingsObj);
    } catch (error) {
      res.json({ shopName: 'FixIt Pro', shopLogo: 'Wrench' });
    }
  });

  app.put("/api/settings", async (req, res) => {
    const settings = req.body;
    try {
      for (const [key, value] of Object.entries(settings)) {
        const { error } = await supabase
          .from("settings")
          .upsert({ key, value }, { onConflict: 'key' });
        if (error) throw error;
      }
      res.json({ message: "Settings updated successfully" });
    } catch (error: any) {
      res.status(500).json({ error: `Failed to update settings: ${error.message}` });
    }
  });

  app.get("/api/repairs", async (req, res) => {
    try {
      const { data, error } = await supabase.from("repairs").select("*").order("createdAt", { ascending: false });
      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch repairs" });
    }
  });

  app.get("/api/repairs/:id", async (req, res) => {
    try {
      const { data, error } = await supabase.from("repairs").select("*").eq("id", req.params.id).single();
      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(404).json({ error: "Repair job not found" });
    }
  });

  app.post("/api/repairs", async (req, res) => {
    const { customerName, customerPhone, deviceType, deviceName, deviceModel, serialNumber, issueDescription, accessories, condition, technicianNotes, estimatedPrice, finalPrice } = req.body;
    const shortId = `REP-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    
    // Create payload and only include fields if they are provided
    const payload: any = {
      id: shortId,
      customerName,
      customerPhone,
      deviceType: deviceType || '',
      deviceName: deviceName || '',
      deviceModel,
      serialNumber,
      issueDescription,
      estimatedPrice,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now
    };

    if (accessories) payload.accessories = accessories;
    if (condition) payload.condition = condition;
    if (technicianNotes) payload.technicianNotes = technicianNotes;
    if (finalPrice !== undefined) payload.finalPrice = finalPrice;

    try {
      const { data, error } = await supabase
        .from("repairs")
        .insert([payload])
        .select()
        .single();
      
      if (error) {
        console.error("Supabase Insert Error Full Details:", JSON.stringify(error, null, 2));
        // If the error is about missing columns, try inserting without them
        const isMissingColumnError = error.message?.toLowerCase().includes("column") || 
                                     error.message?.toLowerCase().includes("does not exist") || 
                                     error.code === '42703';
        
        if (isMissingColumnError) {
          console.log("Attempting fallback insert without optional columns...");
          const corePayload = {
            id: payload.id,
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
            deviceType: payload.deviceType,
            deviceName: payload.deviceName,
            deviceModel: payload.deviceModel,
            serialNumber: payload.serialNumber,
            issueDescription: payload.issueDescription,
            estimatedPrice: payload.estimatedPrice,
            status: payload.status,
            createdAt: payload.createdAt,
            updatedAt: payload.updatedAt
          };
          const retry = await supabase.from("repairs").insert([corePayload]).select().single();
          if (retry.error) {
            console.error("Fallback Insert Error:", retry.error);
            throw retry.error;
          }
          return res.status(201).json({ ...retry.data, _warning: "Some new fields could not be saved because the database needs to be updated." });
        }
        throw error;
      }
      res.status(201).json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "An unexpected error occurred" });
    }
  });

  app.put("/api/repairs/:id", async (req, res) => {
    const { customerName, customerPhone, deviceType, deviceName, deviceModel, serialNumber, issueDescription, accessories, condition, technicianNotes, estimatedPrice, finalPrice, status } = req.body;
    const now = new Date().toISOString();
    
    const payload: any = {
      customerName,
      customerPhone,
      deviceType,
      deviceName,
      deviceModel,
      serialNumber,
      issueDescription,
      estimatedPrice,
      status,
      updatedAt: now
    };

    if (accessories !== undefined) payload.accessories = accessories;
    if (condition !== undefined) payload.condition = condition;
    if (technicianNotes !== undefined) payload.technicianNotes = technicianNotes;
    if (finalPrice !== undefined) payload.finalPrice = finalPrice;

    try {
      const { data, error } = await supabase
        .from("repairs")
        .update(payload)
        .eq("id", req.params.id)
        .select()
        .single();
      
      if (error) {
        console.error("Supabase Update Error Full Details:", JSON.stringify(error, null, 2));
        // More robust check for missing columns
        const isMissingColumnError = error.message?.toLowerCase().includes("column") || 
                                     error.message?.toLowerCase().includes("does not exist") || 
                                     error.code === '42703';
        
        if (isMissingColumnError) {
          console.log("Detected missing column error, retrying with core fields only...");
          const corePayload = {
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
            deviceType: payload.deviceType,
            deviceName: payload.deviceName,
            deviceModel: payload.deviceModel,
            serialNumber: payload.serialNumber,
            issueDescription: payload.issueDescription,
            estimatedPrice: payload.estimatedPrice,
            status: payload.status,
            updatedAt: payload.updatedAt
          };
          const retry = await supabase.from("repairs").update(corePayload).eq("id", req.params.id).select().single();
          if (retry.error) {
            console.error("Fallback Update Error:", retry.error);
            throw retry.error;
          }
          return res.json({ ...retry.data, _warning: "Some new fields could not be saved because the database needs to be updated." });
        }
        throw error;
      }
      res.json(data);
    } catch (error: any) {
      console.error("Update error:", error);
      res.status(500).json({ error: error.message || "Failed to update repair job" });
    }
  });

  app.delete("/api/repairs/:id", async (req, res) => {
    try {
      const { error } = await supabase.from("repairs").delete().eq("id", req.params.id);
      if (error) throw error;
      res.json({ message: "Repair job deleted successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete repair job" });
    }
  });

  app.patch("/api/repairs/:id", async (req, res) => {
    const { status, finalPrice } = req.body;
    const now = new Date().toISOString();
    try {
      const updateData: any = { status, updatedAt: now };
      if (finalPrice !== undefined && !isNaN(finalPrice)) {
        updateData.finalPrice = finalPrice;
      }
      
      const { data, error } = await supabase.from("repairs").update(updateData).eq("id", req.params.id).select().single();
      
      if (error) {
        console.error("Supabase Patch Error Full Details:", JSON.stringify(error, null, 2));
        
        // Check if error is specifically about missing finalPrice column
        const isMissingColumnError = 
          error.message?.toLowerCase().includes("finalprice") || 
          error.message?.toLowerCase().includes("column") || 
          error.code === '42703';

        if (isMissingColumnError && updateData.finalPrice !== undefined) {
          console.log("Retrying PATCH without finalPrice due to missing column...");
          delete updateData.finalPrice;
          const retry = await supabase.from("repairs").update(updateData).eq("id", req.params.id).select().single();
          if (retry.error) throw retry.error;
          return res.json({ ...retry.data, _warning: "The Final Price could not be saved because the 'finalPrice' column does not exist in your database. Please update your Supabase table." });
        }
        throw error;
      }
      res.json(data);
    } catch (error: any) {
      console.error("PATCH Error:", error);
      res.status(500).json({ error: error.message || "Failed to update repair status" });
    }
  });

  app.get("/api/inventory", async (req, res) => {
    try {
      const { data, error } = await supabase.from("inventory").select("*").order("name");
      if (error) throw error;
      res.json(data || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory", async (req, res) => {
    try {
      const { data, error } = await supabase.from("inventory").insert([req.body]).select().single();
      if (error) throw error;
      res.status(201).json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to add item" });
    }
  });

  app.put("/api/inventory/:id", async (req, res) => {
    try {
      const { data, error } = await supabase.from("inventory").update(req.body).eq("id", req.params.id).select().single();
      if (error) throw error;
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to update item" });
    }
  });

  app.delete("/api/inventory/:id", async (req, res) => {
    try {
      const { error } = await supabase.from("inventory").delete().eq("id", req.params.id);
      if (error) throw error;
      res.json({ message: "Item deleted" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete item" });
    }
  });

  app.get("/api/stats", async (req, res) => {
    try {
      const { data: repairs, error } = await supabase.from("repairs").select("status, estimatedPrice, finalPrice, createdAt");
      if (error) throw error;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const stats = {
        pending: repairs.filter(r => r.status === 'PENDING').length,
        repairing: repairs.filter(r => r.status === 'REPAIRING').length,
        completed: repairs.filter(r => r.status === 'COMPLETED').length,
        todayRevenue: repairs.filter(r => r.createdAt >= today).reduce((sum, r) => sum + (r.finalPrice || r.estimatedPrice || 0), 0),
        totalRevenue: repairs.reduce((sum, r) => sum + (r.finalPrice || r.estimatedPrice || 0), 0),
        statusDistribution: [
          { name: 'Pending', value: repairs.filter(r => r.status === 'PENDING').length },
          { name: 'Repairing', value: repairs.filter(r => r.status === 'REPAIRING').length },
          { name: 'Completed', value: repairs.filter(r => r.status === 'COMPLETED').length },
          { name: 'Delivered', value: repairs.filter(r => r.status === 'DELIVERED').length },
        ]
      };
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(vite.middlewares);

    app.use("*", async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith('/api')) return next();
      
      try {
        let template = fs.readFileSync(path.resolve("index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
