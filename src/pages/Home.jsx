import React, { useRef, useEffect, useState } from "react";
import * as faceapi from "face-api.js";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../css/home.css";

// ✅ IMPORTANT: Network IP (same WiFi ma baddha device mate)
const API_URL = process.env.REACT_APP_API_URL;

// ================= ADDED (TIME CONFIG) =================
const START_TIME = 16 * 60 + 30; // 16:30
const END_TIME = 18 * 60;        // 18:00
// ======================================================

function Home() {
  const videoRef = useRef();
  const navigate = useNavigate();

  const whatsappWindowRef = useRef(null);
  const lastDetectedRef = useRef(null);

  const duplicatePopupShownRef = useRef({});
  const unknownPopupShownRef = useRef(false);

  const [users, setUsers] = useState([]);
  const [matchedUser, setMatchedUser] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState("");
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [popupMsg, setPopupMsg] = useState("");

  // ================= ADDED =================
  const [statusLabel, setStatusLabel] = useState("");
  // ========================================

  useEffect(() => {
    loadModels();
    fetchUsers();
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        window.location.reload();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const loadModels = async () => {
    await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
    await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
    await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
    setModelsLoaded(true);
    startVideo();
  };

  const startVideo = () => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(stream => {
        videoRef.current.srcObject = stream;
      })
      .catch(err => console.error(err));
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/users`);
      setUsers(res.data);
    } catch (err) {
      console.error("User fetch error:", err);
    }
  };

  // ================= ADDED (TIME STATUS IMPROVED) =================
  const getStatusByTime = () => {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();

    if (current >= START_TIME && current <= END_TIME) {
      setStatusLabel("IN TIME");
      return 1;
    } else {
      setStatusLabel("OUTSIDE TIME");
      return 0;
    }
  };
  // ===============================================================

  const showPopup = (msg, duration = 2000) => {
    setPopupMsg(msg);
    setTimeout(() => setPopupMsg(""), duration);
  };

  useEffect(() => {
    if (modelsLoaded) {
      const interval = setInterval(() => {
        detectFace();
      }, 300);
      return () => clearInterval(interval);
    }
  }, [modelsLoaded, users]);

  const detectFace = async () => {
    if (!videoRef.current) return;

    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({
        inputSize: 160,
        scoreThreshold: 0.5,
      }))
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (detection && users.length > 0) {
      const labeledDescriptors = users.map(
        u =>
          new faceapi.LabeledFaceDescriptors(u.name, [
            new Float32Array(u.faceDescriptor),
          ])
      );

      const matcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);
      const bestMatch = matcher.findBestMatch(detection.descriptor);

      if (bestMatch.label !== "unknown") {

        unknownPopupShownRef.current = false;

        if (lastDetectedRef.current === bestMatch.label) return;
        lastDetectedRef.current = bestMatch.label;

        const user = users.find(u => u.name === bestMatch.label);
        setMatchedUser(user);

        setStatus(getStatusByTime()); // 0 / 1
        getStatusByTime(); // trigger label update

        const today = new Date().toISOString().split("T")[0];

        try {
          const check = await axios.get(
            `${API_URL}/api/attendance/check/${user.id}/${today}`
          );

          if (check.data.exists) {

            if (!duplicatePopupShownRef.current[user.id]) {
              showPopup("હાજરી પહેલા આવી ગઈ છે", 3000);
              duplicatePopupShownRef.current[user.id] = true;
            }

            setAlreadyMarked(true);

          } else {
            setAlreadyMarked(false);
            duplicatePopupShownRef.current[user.id] = false;
          }

        } catch (err) {
          console.error(err);
        }

        setTimeout(() => {
          lastDetectedRef.current = null;
        }, 3000);

      } else {

        if (lastDetectedRef.current === "unknown") return;

        lastDetectedRef.current = "unknown";

        if (!unknownPopupShownRef.current) {
          showPopup("તમારે પહેલા રજીસ્ટર કરવું પડશે", 3000);
          unknownPopupShownRef.current = true;
        }

        setMatchedUser(null);
        setStatus("");

        setTimeout(() => {
          lastDetectedRef.current = null;
        }, 3000);
      }
    }
  };

  const markAttendance = async () => {
    if (!matchedUser || alreadyMarked) return;

    const now = new Date();
    const date = now.toISOString().split("T")[0];
    const time = now.toLocaleTimeString();

    const s = getStatusByTime();

    try {
      const res = await axios.post(
        `${API_URL}/api/attendance/add`,
        {
          userId: matchedUser.id,
          name: matchedUser.name,
          date,
          time,
          status: s,
        }
      );

      if (res.data.message === "added") {
        showPopup("હાજરી નોંધાઈ ગઈ", 2000);

        const gujDate = new Date().toLocaleDateString("gu-IN");

        const message = `🙏 જય સ્વામિનારાયણ 🙏

તારીખ: ${gujDate}
નામ: ${matchedUser.name}

તમારી હાજરી આવી ગઈ છે`;

        setAlreadyMarked(true);
      } else {
        showPopup("હાજરી પહેલા આવી ગઈ છે", 3000);
      }

    } catch (err) {
      console.error(err);
      showPopup("Error", 3000);
    }

    setMatchedUser(null);
    setStatus("");
  };

  return (
    <div className="home-page">

      <div className="header">
        <h2>Attendance</h2>
        <button onClick={() => navigate("/admin")}>Admin Panel</button>
      </div>

      <div className="camera-box">
        <video ref={videoRef} autoPlay muted className="video" width="400" height="300" />
      </div>

      <div className="info-row">
        <div className="info-box">
          <label>ID</label>
          <input value={matchedUser ? matchedUser.id : ""} readOnly />
        </div>

        <div className="info-box">
          <label>Name</label>
          <input value={matchedUser ? matchedUser.name : ""} readOnly />
        </div>
      </div>

      <div className="status-box">
        <label>Status</label>
        <input value={status} readOnly />
      </div>

      {/* ======================================== */}

      <div className="btn-row">
        <button onClick={markAttendance}>OK</button>
        <button onClick={() => navigate("/add")}>Add Member</button>
      </div>

      {popupMsg && (
        <div className="custom-popup">{popupMsg}</div>
      )}

    </div>
  );
}

export default Home;