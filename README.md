# Afriquira - AI Research Paper Generator

An intelligent research paper generation service that leverages AI to create comprehensive, academic-quality research papers from a topic and country code.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Project Structure](#project-structure)
- [Technologies](#technologies)
- [How It Works](#how-it-works)
- [Environment Variables](#environment-variables)
- [Examples](#examples)

---

## Overview

Afriquira is a Node.js application that automates the creation of scholarly research papers using advanced AI models. Simply provide a research topic and country code, and the system will:

1. Analyze your research parameters
2. Generate a comprehensive research paper
3. Convert the content to a professionally formatted PDF
4. Provide a downloadable link

Before the AI stage the server performs a web-search stage using the Serper Scholar API to collect and rank relevant sources that are passed into the agent as contextual research. This search stage requires a `SERPER_KEY` environment variable (documented below).

This tool is perfect for researchers, students, and academics who need rapid generation of research paper scaffolding and comprehensive analysis on various topics.

---

## Features

- 🤖 **AI-Powered Generation**: Uses OpenAI/Groq API to generate scholarly content
- 📄 **PDF Export**: Automatically converts generated papers to professional PDF format
- 🎨 **Formatted Documents**: Produces well-structured PDFs with proper typography and layout
- 🚀 **RESTful API**: Simple HTTP endpoints for easy integration
- 📥 **File Download**: Direct download links for generated research papers
- ⚡ **Express.js Server**: Fast and lightweight server implementation

---

## Prerequisites

- Node.js (v16 or higher)
- pnpm (v10.33.0 or compatible)
- Serper API Key (for google search)
- Groq API Key (for AI-powered paper generation)

---

## Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd afriquira
```

2. Install dependencies using pnpm:

```bash
pnpm install
```

3. Create a `.env` file in the root directory with your configuration (see [Configuration](#configuration))

---

## Configuration

Create a `.env` file in the project root with the following variables:

```env
# Server Configuration
PORT=3001

SERPER_KEY=your_serper_api_key_here

# Groq API Configuration
GROQ_API_KEY=your_groq_api_key_here
```

### Getting a Serper API Key

1. Visit [serper.dev](https://www.serper.dev)
2. Sign up or log in to your account
3. Navigate to API keys section
4. Create a new API key
5. Copy the key and add it to your `.env` file

### Getting a Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign up or log in to your account
3. Navigate to API keys section
4. Create a new API key
5. Copy the key and add it to your `.env` file

---

## Usage

### Starting the Server

```bash
pnpm start
```

The server will start on port `3001` (or the port specified in your `.env` file).

You should see output like:

```
Server is running on port 3001
```

### Making Requests

Use the API endpoints to generate research papers (see [API Endpoints](#api-endpoints) section).

---

## API Endpoints

### 1. Welcome Endpoint

**GET** `/`

Returns a welcome message.

**Response:**

```json
{
  "message": "Welcome to the Afriquira Agent API"
}
```

### 2. Health Check Endpoint

**GET** `/health`

Check the server status and uptime.

**Response:**

```json
{
  "status": "ok",
  "uptime": 1234.567
}
```

### 3. Generate Research Paper

**POST** `/agent`

Generate a new research paper based on topic and country code.

**Request Body:**

```json
{
  "topic": "Yoruba Heritage and Cultural Preservation in Modern Times",
  "countryCode": "ng"
}
```

**Response:**

```json
{
  "message": "PDF generated",
  "docLink": "http://127.0.0.1:3001/outputs/yoruba_heritage_and_cultural_preservation_in_modern_times.pdf"
}
```

**Error Response (Missing Fields):**

```json
{
  "error": "Topic and country code are required"
}
```

### 4. Download Generated PDF

**GET** `/outputs/:filename`

Download a previously generated PDF file.

**Example:**

```
GET /outputs/yoruba_heritage_and_cultural_preservation_in_modern_times.pdf
```

**Response:** Binary PDF file

**Error Response:**

```json
{
  "error": "File not found"
}
```

---

## Project Structure

```
afriquira/
  ├── index.js                          # Main application entry point
  ├── package.json                      # Project dependencies and scripts
  ├── pnpm-lock.yaml                    # Dependency lock file
  ├── README.md                         # This file
  ├── .env                              # Environment variables (create this)
  ├── .env.template                     # Environment variables template
  ├── outputs/                          # Generated PDF storage
  └──public
    └── index.ejs                       # Frontend index file
  └──src/
    └── controllers/
      ├── agent.controller.js           # AI request and response handler
      └── download.controller.js        # Download request and response handler
    └── helpers/
      └── sysPrompt.js                  # System prompt for AI research generation
    └── router/
      └── route.js                      # Express route definitions
    └── services/
      ├── agent.service.js              # Core AI research paper generation logic
      ├── searchAndBuild.service.js     # Google search and build context
      └── generatePdf.service.js        # PDF generation and formatting service
```

---

## Technologies

- **Express.js** (^5.2.1) - Web server framework
- **OpenAI SDK** (^6.37.0) - AI API client (used with Groq)
- **PDFKit** (^0.18.0) - PDF document generation
- **fs-extra** (^11.3.5) - Enhanced file system operations
- **pnpm** - Fast, disk-space efficient package manager

---

## How It Works

### Workflow

1. **Request Received**: User sends a POST request to `/agent` with topic and countryCode
2. **Input Validation**: Server validates that both topic and countryCode are provided
3. **Search Stage**: The server queries Serper Scholar (using `SERPER_KEY`) to fetch and rank relevant sources; the results are assembled into a research context
4. **AI Processing**: The assembled context is sent to Groq's AI model with a specialized system prompt
5. **Content Generation**: AI generates comprehensive academic content based on the topic and the collected sources
6. **PDF Creation**: Generated content is formatted and converted to a professional PDF
7. **File Storage**: PDF is saved to the `outputs/` directory
8. **Response**: Server returns a download link to the generated PDF

### Key Components

**searchAndBuild.service.js**

- Provide the topic and country code
- Search google for the topic via the api
- Clean and rate the result
- Build the context for the AI agent

**agent.service.js**

- Handles communication with Groq API
- Manages the conversation flow with the AI model
- Coordinates PDF generation
- Returns download links

**generatePdf.service.js**

- Parses generated text content
- Creates formatted PDF documents
- Applies professional styling and typography
- Structures content with headings, subheadings, and sections

**sysPrompt.js**

- Defines the behavior and capabilities of the AI agent
- Specifies research requirements and academic standards
- Guides the AI in content generation

---

## Environment Variables

| Variable       | Description                                                        | Example           |
| -------------- | ------------------------------------------------------------------ | ----------------- |
| `PORT`         | Server port (optional, defaults to 3001)                           | `3001`            |
| `GROQ_API_KEY` | Your Groq API key for AI requests                                  | `gsk_xxxxxxxx...` |
| `SERPER_KEY`   | API key for Serper Scholar search (used to fetch research sources) | `c1ab63de...`     |

---

## Examples

### Example 1: Generate a Paper on Yoruba Culture

```bash
curl -X POST http://localhost:3001/agent \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Yoruba Heritage and Cultural Preservation",
    "countryCode": "ng"
  }'
```

**Response:**

```json
{
  "message": "PDF generated",
  "docLink": "http://127.0.0.1:3001/outputs/yoruba_heritage_and_cultural_preservation.pdf"
}
```

### Example 2: Check Server Health

```bash
curl http://localhost:3001/health
```

**Response:**

```json
{
  "status": "ok",
  "uptime": 127.456
}
```

### Example 3: Download Generated Paper

```bash
curl -O http://localhost:3001/outputs/yoruba_heritage_and_cultural_preservation.pdf
```

## Error Handling

The API implements comprehensive error handling:

- **400 Bad Request**: Missing required fields (topic or countryCode)
- **404 Not Found**: Requested PDF file not found
- **500 Internal Server Error**: Processing error during paper generation

---

## Notes

- Generated PDFs are stored in the `outputs/` directory and persist across sessions
- The AI model used is `openai/gpt-oss-20b` from Groq
- File names are automatically sanitized from the topic (special characters removed, spaces replaced)
- The application includes a system prompt that guides the AI to generate academic-quality research papers
- Ensure adequate server resources for processing research paper generation requests

## Future Enhancements

- [ ] Add authentication and authorization
- [ ] Implement request queuing for concurrent paper generation
- [ ] Add support for multiple output formats (Word, LaTeX)
- [ ] Implement caching for frequently requested topics
- [ ] Add progress tracking for long-running paper generation
- [ ] Support custom system prompts and AI models
- [ ] Add analytics and usage tracking

---
