import React, { useRef, useEffect, useState } from "react";
import * as faceapi from "face-api.js";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../css/addmember.css";

// ✅ IMPORTANT: Network IP (2 mobile use mate)
const API_URL = process.env.REACT_APP_API_URL;

function AddMember() {
  const videoRef = useRef();
  const navigate = useNavigate();

  const [id, setId] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [descriptor, setDescriptor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState(false);

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    await loadModels();
    await fetchLastId();
    startVideo();
    setLoading(false);
  };

  const loadModels = async () => {
    await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
    await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
    await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
  };

  const fetchLastId = async () => {
    try {
      // ✅ CHANGED (localhost → IP)
      const res = await axios.get(`${API_URL}/api/users/lastid`);
      setId((res.data.lastId || 0) + 1);
    } catch {
      setId(1);
    }
  };

  const startVideo = () => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then(stream => (videoRef.current.srcObject = stream))
      .catch(err => console.log(err));
  };

  const captureFace = async () => {
    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (detection) {
      setDescriptor(Array.from(detection.descriptor));
      alert("Face Captured!");
    } else {
      alert("Face not detected!");
    }
  };

  const handleSubmit = async () => {
    if (!name || !descriptor) {
      alert("Name and Face required!");
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(videoRef.current, 0, 0);

      const blob = await new Promise(resolve =>
        canvas.toBlob(resolve, "image/jpeg")
      );

      const formData = new FormData();
      formData.append("id", id);
      formData.append("name", name);
      formData.append("phone", phone);
      formData.append("faceDescriptor", JSON.stringify(descriptor));
      formData.append("image", blob, "photo.jpg");

      // ✅ CHANGED (localhost → IP)
      await axios.post(`${API_URL}/api/users/add`, formData);

      // ✅ only show popup (NO redirect)
      setSuccessMsg(true);

    } catch (err) {
      console.error(err);
      alert("Error adding member!");
    }
  };

  return (
    <div className="add-member-page">
      <div className="add-member-card">
        <h2>Add Member</h2>

        {loading ? (
          <p>Loading Models...</p>
        ) : (
          <video ref={videoRef} autoPlay muted className="video" />
        )}

        <p>ID: {id}</p>

        <input
          type="text"
          placeholder="Enter Name"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        <input
          type="text"
          placeholder="Phone (optional)"
          value={phone}
          onChange={e => setPhone(e.target.value)}
        />

        <div className="btn-group">
          <button onClick={captureFace}>Capture Face</button>
          <button onClick={handleSubmit}>Add Member</button>
        </div>

        {/* ✅ Back Button manually */}
        <button onClick={() => navigate("/")} className="back-btn">
          Back to Home
        </button>

      </div>

      {successMsg && (
        <div className="success-popup">
          Member Added Successfully!
        </div>
      )}
    </div>
  );
}

export default AddMember;