import {createApp} from "./app.js";
import {env} from "./config/env.js";
import {logger} from "./config/logger.js";
import {connectDatabase,disconnectDatabase} from "./db/connection.js";
const app=createApp();const server=app.listen(env.API_PORT,()=>logger.info({port:env.API_PORT},"RevPilot API listening"));
async function shutdown(signal:string){logger.info({signal},"Shutting down");server.close(async()=>{await disconnectDatabase();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();}
process.on("SIGTERM",()=>void shutdown("SIGTERM"));process.on("SIGINT",()=>void shutdown("SIGINT"));
void connectDatabase().catch(error=>logger.error({err:error},"MongoDB unavailable; readiness remains degraded"));
