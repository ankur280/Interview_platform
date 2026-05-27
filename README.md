# CognitiveAI - Collaborative Technical Coding Interview Platform

An elite full-stack coding assessment workspace designed for technical recruiters and engineering candidates. Features dual auth logins, WebSocket real-time editor character matching, peer-to-peer WebRTC video calling, dynamic AI code analysis heuristics, and Microsoft Word report downloaders.

---

## 🌟 Full-Stack Feature Highlights

- **Dual Authentication Portals**: Separated glassmorphic views for **Interviewers** and **Candidates**. Register real credentials in a local `database.json` registry file.
- **Interviewer Session Manager**: Recruiter dashboard allows spawning random dynamic Session Room IDs (e.g. `ROOM-4829`) and launching the live room coordinates.
- **WebSocket Synchronization Gateway**:
  - Bridges active rooms via asynchronous FastAPI WebSockets.
  - **Collaborative Editor**: Syncs code edits key-by-key instantly between interviewer and candidate screens *without* breaking cursor coordinate focus.
  - **Environment Controls Sync**: Synchronizes algorithmic selections and languages (Python, JS, C++, Java) in real-time.
  - **Diagnostics Relay**: Running the AI Judge synchronizes compilation terminals, ratings, and critiques to both participants' screens simultaneously.
- **WebRTC Peer-to-Peer Video Call**:
  - Connects interviewer and student camera/microphone streams directly peer-to-peer using STUN servers and our WebSocket signaling route.
  - Features real-time webcam and audio mic controls.
  - Gracefully falls back to high-fidelity SVG avatar visuals and canvas waveforms if webcam hardware is active-disabled.
- **MS Word Transcript Generator**:
  - Assembles session metadata (room ID, dates, candidate, reviewer), final compiled code, complexity critiques, and complete chronological chat histories.
  - Generates custom formatted HTML structures and downloads a fully-compatible Microsoft Word `.doc` file directly on the browser.

---

## 🚀 Running the Full-Stack Application

Since the server relies on standard asynchronous Python frameworks, you can spin up the full platform instantly:

### Step 1: Install Dependencies
Run the command below (if not already completed):
```bash
pip3 install fastapi uvicorn websockets
```

### Step 2: Run the Server
Launch the FastAPI backend using `uvicorn`:
```bash
python3 server.py
```

### Step 3: Open in Browser
Visit **[http://localhost:8000](http://localhost:8000)** in your web browser.

---

## 👥 How to Test Multi-User Coordination

To verify real-time collaboration:

1. **Open two separate browser windows** (or one normal and one incognito window) pointing to [http://localhost:8000](http://localhost:8000).
2. **Window 1 (Interviewer)**:
   - Click **Interviewer Portal**.
   - Switch mode to **Sign Up**, register an account, and log in.
   - Click **Generate Live Session** -> A unique room ID appears.
   - Click **Launch Room**.
3. **Window 2 (Candidate)**:
   - Click **Student Portal**.
   - Register a candidate account and log in.
   - Enter the generated room ID from Window 1 and click **Connect Workspace**.
4. **Test Real-Time Syncing**:
   - Type code in the editor in Window 2; observe character updates synchronize instantly in Window 1.
   - Select a different language or problem in Window 1; observe the workspace and question text adjust immediately in Window 2.
   - Type a chat in either window; observe it appear instantly on both panels.
   - Click **Run & Judge Code** in either window; observe compilation diagnostics and AI complexity metrics pop up simultaneously on both screens!
   - Accept camera prompts in both browsers to establish a direct WebRTC video/audio call!
