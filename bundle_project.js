const fs = require('fs');
const path = require('path');

const outputFile = 'SAFEHER_FULL_ARCHITECTURE_AND_CODEBASE.txt';
let output = '';

output += `================================================================================\n`;
output += `SAFEHER — FULL-STACK ARCHITECTURE, DATABASE SCHEMA & COMPLETE CODEBASE DUMP\n`;
output += `Generated on: ${new Date().toISOString()}\n`;
output += `================================================================================\n\n`;

output += `SYSTEM OVERVIEW:\n`;
output += `SafeHer is an AI-Powered Women Safety Surveillance and Real-Time Emergency Response System.\n`;
output += `Architecture: Monorepo with Node.js/Express/Socket.IO backend (PostgreSQL + PostGIS / SQLite fallback)\n`;
output += `and React 18 / TypeScript / Vite / Tailwind CSS / Leaflet (Google Maps layers) frontend.\n\n`;

output += `KEY CAPABILITIES:\n`;
output += `1. 3-Second Hold SOS Engine with Single-Incident Guarantee & Recipient Fanout (Police + Verified Family).\n`;
output += `2. Real-Time Socket.IO Hub with JWT Authentication, Role Rooms, Incident Rooms, and Live GPS Tracking.\n`;
output += `3. Acoustic Distress AI & Speech Recognition (3x HELP/Distress audio keywords detection within 15s window).\n`;
output += `4. Live Camera Surveillance Feed with FPS telemetry & Pluggable AI Inference Interface (Mock / FastAPI).\n`;
output += `5. Nearest-Police-Station CAD Dispatch Engine with Haversine distance & precinct routing.\n`;
output += `6. SafeMap Google Navigation with Autocomplete Place Search & Anonymized Incident Heatmap.\n`;
output += `7. Multi-Persona Portals: Woman Shield, Police CAD Console, Family Guardian Portal, Admin Simulation Suite.\n\n`;

output += `================================================================================\n`;
output += `TABLE OF CONTENTS & FILE MANIFEST\n`;
output += `================================================================================\n\n`;

const IGNORED_DIRS = ['node_modules', '.git', 'dist', '.vscode', '.system_generated', 'brain'];
const ALLOWED_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.json', '.sql', '.html', '.css', '.md', '.yml', '.yaml', '.svg'];

function getFiles(dir, fileList = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.includes(entry.name)) {
        getFiles(fullPath, fileList);
      }
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ALLOWED_EXTS.includes(ext) && entry.name !== outputFile && entry.name !== 'bundle_project.js') {
        fileList.push(fullPath);
      }
    }
  }
  return fileList;
}

const allFiles = getFiles('.');

allFiles.sort().forEach((file, idx) => {
  const relPath = path.relative('.', file).replace(/\\/g, '/');
  output += `${(idx + 1).toString().padStart(3, ' ')}. ${relPath}\n`;
});

output += `\n================================================================================\n`;
output += `SOURCE CODE LISTING\n`;
output += `================================================================================\n\n`;

allFiles.forEach((file) => {
  const relPath = path.relative('.', file).replace(/\\/g, '/');
  output += `\n` + `=`.repeat(80) + `\n`;
  output += `FILE: ${relPath}\n`;
  output += `=`.repeat(80) + `\n\n`;

  try {
    const content = fs.readFileSync(file, 'utf8');
    output += content + `\n`;
  } catch (err) {
    output += `[Error reading file content: ${err.message}]\n`;
  }
});

fs.writeFileSync(outputFile, output, 'utf8');
console.log(`Successfully compiled entire website codebase into ${outputFile} (${Math.round(output.length / 1024)} KB).`);
