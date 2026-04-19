import React, { useRef, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../css/addmember.css";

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
    const faceapi = await import("face-api.js");

    await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
    await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
    await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
  };

  const fetchLastId = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/users/lastid`);
      setId((res.data.lastId || 0) + 1);
    } catch {
      setId(1);
    }
  };

  const startVideo = () => {
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((stream) => (videoRef.current.srcObject = stream))
      .catch((err) => console.log(err));
  };

  const captureFace = async () => {
    const faceapi = await import("face-api.js");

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

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg")
      );

      const formData = new FormData();
      formData.append("id", id);
      formData.append("name", name);
      formData.append("phone", phone);
      formData.append("faceDescriptor", JSON.stringify(descriptor));
      formData.append("image", blob, "photo.jpg");

      await axios.post(`${API_URL}/api/users/add`, formData);

      setSuccessMsg(true);
    } catch (err) {
      console.error(err);
      alert("Error adding member!");
    }
  };

  return (
    <div className="add-member-page">
      <video ref={videoRef} autoPlay muted className="video" />

      <p>ID: {id}</p>

      <input
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="Phone"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />

      <button onClick={captureFace}>Capture Face</button>
      <button onClick={handleSubmit}>Add Member</button>

      <button onClick={() => navigate("/")}>Back</button>

      {successMsg && <div>Member Added Successfully!</div>}
    </div>
  );
}

export default AddMember;