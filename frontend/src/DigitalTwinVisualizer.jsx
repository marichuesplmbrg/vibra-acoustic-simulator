import React, { useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const DigitalTwinVisualizer = ({ data }) => {
  const mountRef = useRef(null);
  const [hoverInfo, setHoverInfo] = useState(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // ✅ Scene, Camera, Rendexrer setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(
      mountRef.current.clientWidth,
      mountRef.current.clientHeight
    );
    renderer.setClearColor(0x0f0f0f, 1);
    mountRef.current.innerHTML = "";
    mountRef.current.appendChild(renderer.domElement);

    // ✅ Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(2, 2, 5);
    scene.add(directionalLight);

    // ✅ Camera position
    camera.position.set(0, 2, 4);

    // ✅ Orbit Controls (user can zoom, rotate, pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.enablePan = true;

    // ✅ Ground plane
    const planeGeometry = new THREE.PlaneGeometry(10, 10);
    const planeMaterial = new THREE.MeshStandardMaterial({
      color: 0x222222,
      side: THREE.DoubleSide,
    });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.001;
    scene.add(plane);

    // ✅ Sensor origin (bigger & brighter)
    const sphereGeometry = new THREE.SphereGeometry(0.1, 32, 32);
    const sphereMaterial = new THREE.MeshStandardMaterial({ color: 0x00bfff });
    const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    sphere.position.set(0, 0.5, 0);
    scene.add(sphere);

    // ✅ Boxes (from data)
    const boxes = [];
    data.forEach((point) => {
      const distance = parseFloat(point.distance);
      const angle = parseFloat(point.angle);
      const rt60 = parseFloat(point.rt60);
      const layer = parseFloat(point.layer) || 0;
      const yOffset = layer * 0.5; // adjust height spacing between layers
      if (isNaN(distance) || isNaN(angle)) return;

      let color = 0x00ff88;
      if (point.classification.toLowerCase().includes("hot")) color = 0xff4500;
      else if (point.classification.toLowerCase().includes("dead"))
        color = 0x00ffcc;

      const boxGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      const boxMaterial = new THREE.MeshStandardMaterial({ color });
      const box = new THREE.Mesh(boxGeometry, boxMaterial);

      const radians = (angle * Math.PI) / 180;
      const radius = distance / 100;
      box.position.set(
        Math.cos(radians) * radius,
        yOffset, // 🆕 position based on layer
        Math.sin(radians) * radius
      );

      box.userData = {
        angle,
        distance,
        rt60,
        classification: point.classification,
        layer, // 🆕
      };


      scene.add(box);
      boxes.push(box);
    });

    // ✅ Raycaster setup
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // ✅ Handle hover
    const onMouseMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    renderer.domElement.addEventListener("mousemove", onMouseMove);

    // ✅ Animation Loop (no auto-rotation)
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      raycaster.setFromCamera(mouse, camera);

      const intersects = raycaster.intersectObjects(boxes);
      if (intersects.length > 0) {
        const obj = intersects[0].object;
        const { angle, distance, rt60, classification } = obj.userData;

        const pos = obj.position.clone();
        pos.project(camera); // project 3D pos to 2D
        const x = ((pos.x + 1) / 2) * renderer.domElement.clientWidth;
        const y = ((-pos.y + 1) / 2) * renderer.domElement.clientHeight;

        setHoverInfo({
          x,
          y,
          angle,
          distance,
          rt60,
          classification,
        });
      } else {
        setHoverInfo(null);
      }

      renderer.render(scene, camera);
    };
    animate();

    // ✅ Cleanup
    return () => {
      renderer.domElement.removeEventListener("mousemove", onMouseMove);
      controls.dispose();
      renderer.dispose();
      scene.clear();
    };
  }, [data]);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "radial-gradient(circle, #1a1a1a, #000)",
        borderRadius: "12px",
      }}
    >
      {hoverInfo && (
        <div
          style={{
            position: "absolute",
            top: hoverInfo.y - 80,
            left: hoverInfo.x - 60,
            background: "rgba(0,0,0,0.8)",
            color: "#fff",
            padding: "6px 8px",
            borderRadius: "6px",
            pointerEvents: "none",
            fontSize: "0.8rem",
            textAlign: "center",
            border: "1px solid rgba(255,255,255,0.3)",
            transform: "translate(-50%, -100%)",
          }}
        >
        <strong>{hoverInfo.classification}</strong>
        <br />
        Angle: {hoverInfo.angle}°
        <br />
        Distance: {hoverInfo.distance} cm
        <br />
        RT60: {hoverInfo.rt60}s
        <br />
        Layer: {hoverInfo.layer}
        </div>
      )}
    </div>
  );
};

export default DigitalTwinVisualizer;
