# LICET Academic Intelligence Dashboard

A production-grade web application for B.Tech Information Technology students at LICET to calculate and analyze their CGPA based on R-2024 curriculum and CBCS grading system.

## Setup Instructions

1. Clone or download the repository.
2. Navigate to \`licet-cgpa/backend\` and create a \`.env\` file based on \`.env.example\`.
3. Add your Anthropic API Key and Google Service Account JSON path in the backend \`.env\` file.

### Running Locally

**Backend:**
\`\`\`bash
cd backend
npm install
npm run dev
\`\`\`

**Frontend:**
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`

### Running via Docker Compose
\`\`\`bash
docker-compose up --build
\`\`\`
