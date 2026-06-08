import fs from "fs";
import path from "path";

const nextDir = path.join(process.cwd(), ".next");
if (fs.existsSync(nextDir)) {
  fs.rmSync(nextDir, { recursive: true, force: true });
  console.log("Cache .next removido.");
} else {
  console.log("Nenhum cache .next encontrado.");
}
