# KakaoTalk Analyzer 📊

A simple, private, and fun web tool to analyze your KakaoTalk chat logs.
Run it locally to see who talks the most, who is the "Night Owl", and more!

## Features
- **Privacy First**: Analysis happens 100% in your browser. Your data is never sent to a server.
- **Fun Stats**:
  - **Talkative**: Who sends the most messages?
  - **Night Owl / Early Bird**: Who texts at weird hours?
  - **Novelist**: Who writes long paragraphs?
- **Drag & Drop**: Simply drop your exported `.txt` file.

## How to Run

### 1. Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.
*(You likely already do!)*

### 2. Install Dependencies
Open your terminal (Command Prompt or Terminal) in this folder and run:
```bash
npm install
```

### 3. Start the App
Run the development server:
```bash
npm run dev
```

### 4. Open in Browser
Visit **[http://localhost:3000](http://localhost:3000)** (or `http://localhost:3001` if 3000 is taken).

## How to Export Chat
1. Open a Chatroom in KakaoTalk.
2. Go to **Menu (Hamburger icon) > Settings (Gear icon)**.
3. Scroll down to **Export Messages**.
4. Select **"Text only"**.
5. Save the file and drop it into this website!
