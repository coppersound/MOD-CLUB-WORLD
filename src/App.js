import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  X,
  Box as BoxIcon,
  MousePointer2,
  CircuitBoard,
  Tv,
  Wrench,
  Lock,
  Ticket,
  PlayCircle,
} from "lucide-react";

const JOIN_URL = "https://www.coppersoundpedals.com/shop/p/mod-club-membership";

export default function ModClubExperience() {
  const mountRef = useRef(null);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [hoveredLabel, setHoveredLabel] = useState(null);

  // Refs for 3D state
  const interactablesRef = useRef([]);
  const animatedComponentsRef = useRef([]);
  const obstaclesRef = useRef([]); // Restored the missing obstacles ref
  const controlsRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const sceneContainerRef = useRef(null);

  useEffect(() => {
    // --- INJECT TAILWIND CSS DYNAMICALLY ---
    if (!document.getElementById("tailwind-cdn")) {
      const script = document.createElement("script");
      script.id = "tailwind-cdn";
      script.src = "https://cdn.tailwindcss.com";
      document.head.appendChild(script);
    }

    if (!mountRef.current) return;

    // --- 1. CONFIGURATION ---
    const CONFIG = {
      colors: {
        pcb: 0x080808,
        breadboard: 0xfcfcfc,
        wireInsulation: [
          0xff3333, 0x222222, 0x33cc33, 0xeeeeee, 0xffaa00, 0x3366ff,
        ],
        rainbow: [
          0xff0000, 0xff7f00, 0xffff00, 0x00ff00, 0x0000ff, 0x4b0082, 0x9400d3,
        ],
        ledColors: [0xff0000, 0x00ff00, 0x0088ff, 0xffaa00],
      },
    };

    // --- 2. TEXTURE GENERATORS ---
    const createWoodTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#2c1508";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.globalCompositeOperation = "overlay";
      for (let i = 0; i < 800; i++) {
        ctx.strokeStyle = `rgba(0,0,0,${Math.random() * 0.4})`;
        ctx.lineWidth = 1 + Math.random() * 3;
        ctx.beginPath();
        const x = Math.random() * 1024;
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(
          x + Math.random() * 80 - 40,
          512,
          x - Math.random() * 80 + 40,
          1024,
          x,
          1024
        );
        ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    };

    const createKnurlTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = "#dddddd";
      ctx.lineWidth = 1;
      for (let i = -64; i < 128; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 64, 64);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i, 64);
        ctx.lineTo(i + 64, 0);
        ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    };

    const createPCBTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#050505";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.strokeStyle = "#2a2a2a";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (let i = 0; i < 120; i++) {
        const sx = Math.random() * 1024;
        const sy = Math.random() * 1024;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        let cx = sx,
          cy = sy;
        for (let j = 0; j < 4; j++) {
          if (j % 2 === 0)
            cx += (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 120);
          else
            cy += (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 120);
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
        ctx.fillStyle = "#333";
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1);
      return tex;
    };

    const createBreadboardTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cols = 63;
      const padX = canvas.width / cols;
      const padY = canvas.height / 12;
      ctx.fillStyle = "#0a0a0a";
      for (let x = 1; x < cols - 1; x++) {
        for (let y = 0; y < 12; y++) {
          if (y === 5 || y === 6) continue;
          ctx.beginPath();
          ctx.arc(
            x * padX + padX / 2,
            y * padY + padY / 2,
            padX * 0.14,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#cc0000";
      ctx.beginPath();
      ctx.moveTo(padX * 2, padY * 0.5);
      ctx.lineTo(canvas.width - padX * 2, padY * 0.5);
      ctx.stroke();
      ctx.strokeStyle = "#0000cc";
      ctx.beginPath();
      ctx.moveTo(padX * 2, canvas.height - padY * 0.5);
      ctx.lineTo(canvas.width - padX * 2, canvas.height - padY * 0.5);
      ctx.stroke();
      return new THREE.CanvasTexture(canvas);
    };

    const createResistorTexture = (colors) => {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");
      const bodyColor = "#6495ED";
      ctx.fillStyle = bodyColor;
      ctx.fillRect(0, 0, 64, 128);
      const imageData = ctx.getImageData(0, 0, 64, 128);
      for (let i = 0; i < imageData.data.length; i += 4) {
        const grain = (Math.random() - 0.5) * 20;
        imageData.data[i] += grain;
        imageData.data[i + 1] += grain;
        imageData.data[i + 2] += grain;
      }
      ctx.putImageData(imageData, 0, 0);
      const grad = ctx.createLinearGradient(0, 0, 64, 0);
      grad.addColorStop(0, "rgba(0, 10, 40, 0.5)");
      grad.addColorStop(0.2, "rgba(0, 10, 40, 0.1)");
      grad.addColorStop(0.5, "rgba(255, 255, 255, 0.3)");
      grad.addColorStop(0.8, "rgba(0, 10, 40, 0.1)");
      grad.addColorStop(1, "rgba(0, 10, 40, 0.5)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
      const bandHeight = 11;
      const positions = [32, 48, 62, 90];
      colors.forEach((col, i) => {
        if (i >= positions.length) return;
        ctx.fillStyle =
          typeof col === "number"
            ? `#${col.toString(16).padStart(6, "0")}`
            : col;
        ctx.fillRect(0, positions[i], 64, bandHeight);
      });
      return new THREE.CanvasTexture(canvas);
    };

    const createOLEDTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 128;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = "#00ffff";
      ctx.font = "16px monospace";
      ctx.fillText("BOOT_SEQ: OK", 10, 20);
      ctx.fillText("LFO: SYNC", 10, 40);
      ctx.fillStyle = "#ffff00";
      ctx.fillText("WAVEFORM:", 10, 65);
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 200; i++) {
        const y = 90 + Math.sin(i * 0.1) * 20;
        if (i === 0) ctx.moveTo(10 + i, y);
        else ctx.lineTo(10 + i, y);
      }
      ctx.stroke();
      return new THREE.CanvasTexture(canvas);
    };

    // --- 3. MATERIALS ---
    const mats = {
      lead: new THREE.MeshStandardMaterial({
        color: 0xd0d0d0,
        metalness: 1.0,
        roughness: 0.15,
      }),
      darkPlastic: new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 0.2,
        metalness: 0.1,
      }),
      bluePlastic: new THREE.MeshStandardMaterial({
        color: 0x0044aa,
        roughness: 0.3,
      }),
      redPlastic: new THREE.MeshStandardMaterial({
        color: 0xaa2222,
        roughness: 0.2,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.1,
        metalness: 0.95,
      }),
      chip: new THREE.MeshStandardMaterial({
        color: 0x080808,
        roughness: 0.3,
        metalness: 0.2,
      }),
      wima: new THREE.MeshPhysicalMaterial({
        color: 0xcc0000,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1.0,
      }),
      greenPCB: new THREE.MeshStandardMaterial({
        color: 0xc67d30,
        roughness: 0.3,
        metalness: 0.1,
      }),
      potBody: new THREE.MeshStandardMaterial({
        color: 0xc67d30,
        roughness: 0.2,
        metalness: 0.1,
      }),
      potShaft: new THREE.MeshStandardMaterial({
        color: 0xcccccc,
        roughness: 0.4,
        metalness: 0.6,
        bumpMap: createKnurlTexture(),
        bumpScale: 0.05,
      }),
      potMetal: new THREE.MeshStandardMaterial({
        color: 0xcccccc,
        roughness: 0.2,
        metalness: 0.8,
      }),
      oled: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 }),
      screen: new THREE.MeshBasicMaterial({ map: createOLEDTexture() }),
      diodeGlass: new THREE.MeshPhysicalMaterial({
        color: 0xff6600,
        transmission: 0.6,
        opacity: 0.8,
        transparent: true,
        roughness: 0.1,
        metalness: 0.1,
      }),
      pcb: new THREE.MeshStandardMaterial({
        map: createPCBTexture(),
        roughness: 0.4,
        metalness: 0.3,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: createWoodTexture(),
        color: 0x2c1508,
        roughness: 0.6,
        metalness: 0.05,
      }),
      breadboard: new THREE.MeshStandardMaterial({
        map: createBreadboardTexture(),
        color: 0xffffff,
        roughness: 0.4,
        metalness: 0.05,
      }),
      capElec: new THREE.MeshStandardMaterial({
        color: 0x222222,
        roughness: 0.2,
        metalness: 0.4,
      }),
      capStripe: new THREE.MeshStandardMaterial({
        color: 0xdddddd,
        roughness: 0.5,
      }),
    };

    // --- 4. FACTORIES ---
    const createResistor = (colors, value) => {
      const group = new THREE.Group();
      const points = [];
      const rEnd = 0.14;
      const rMid = 0.11;
      const length = 0.65;
      points.push(
        new THREE.Vector2(0, 0),
        new THREE.Vector2(rEnd * 0.7, 0),
        new THREE.Vector2(rEnd, 0.02),
        new THREE.Vector2(rEnd, 0.12),
        new THREE.Vector2(rMid, 0.2),
        new THREE.Vector2(rMid, length - 0.2),
        new THREE.Vector2(rEnd, length - 0.12),
        new THREE.Vector2(rEnd, length - 0.02),
        new THREE.Vector2(rEnd * 0.7, length),
        new THREE.Vector2(0, length)
      );
      const bodyGeo = new THREE.LatheGeometry(points, 32);
      bodyGeo.translate(0, -length / 2, 0);
      bodyGeo.rotateZ(Math.PI / 2);
      const bodyMat = new THREE.MeshStandardMaterial({
        map: createResistorTexture(colors),
        roughness: 0.3,
        metalness: 0.1,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.16;
      body.castShadow = true;
      group.add(body);
      function makeLead(offsetX) {
        const startX = offsetX > 0 ? 0.32 : -0.32;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(startX, 0.16, 0),
          new THREE.Vector3(offsetX, 0.16, 0),
          new THREE.Vector3(offsetX, 0.0, 0),
          new THREE.Vector3(offsetX, -0.4, 0),
        ]);
        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 8, 0.015, 8, false),
          mats.lead
        );
        mesh.castShadow = true;
        return mesh;
      }
      group.add(makeLead(0.42));
      group.add(makeLead(-0.42));
      group.userData = {
        name: "Resistor",
        desc: "1/4W Metal Film",
        val: value,
        type: "Passive",
      };
      return group;
    };

    const createIC = (model, pins) => {
      const group = new THREE.Group();
      const width = 0.8;
      const length = pins * 0.12;
      const height = 0.25;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(length, height, width),
        mats.chip
      );
      body.position.y = 0.3;
      body.castShadow = true;
      group.add(body);
      const dot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12),
        new THREE.MeshBasicMaterial({ color: 0x333333 })
      );
      dot.position.set(-length / 2 + 0.3, 0.43, -width / 4);
      group.add(dot);
      const sGeo = new THREE.BoxGeometry(0.04, 0.05, 0.15);
      const pGeo = new THREE.BoxGeometry(0.04, 0.25, 0.05);
      for (let i = 0; i < pins / 2; i++) {
        const x = (i - pins / 4 + 0.5) * 0.22;
        const s1 = new THREE.Mesh(sGeo, mats.lead);
        s1.position.set(x, 0.25, width / 2);
        group.add(s1);
        const p1 = new THREE.Mesh(pGeo, mats.lead);
        p1.position.set(x, 0.125, width / 2 + 0.05);
        p1.rotation.x = 0.3;
        group.add(p1);
        const s2 = new THREE.Mesh(sGeo, mats.lead);
        s2.position.set(x, 0.25, -width / 2);
        group.add(s2);
        const p2 = new THREE.Mesh(pGeo, mats.lead);
        p2.position.set(x, 0.125, -width / 2 - 0.05);
        p2.rotation.x = -0.3;
        group.add(p2);
      }
      group.userData = {
        name: "IC " + model,
        desc: "Integrated Circuit",
        val: String(pins) + " Pin DIP",
        type: "Active",
      };
      return group;
    };

    const createDiode = () => {
      const group = new THREE.Group();
      const geo = new THREE.CylinderGeometry(0.08, 0.08, 0.4, 16);
      geo.rotateZ(Math.PI / 2);
      const body = new THREE.Mesh(geo, mats.diodeGlass);
      body.position.y = 0.12;
      body.castShadow = true;
      group.add(body);
      const bandGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.1, 16);
      bandGeo.rotateZ(Math.PI / 2);
      const band = new THREE.Mesh(
        bandGeo,
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      band.position.set(-0.12, 0.12, 0);
      group.add(band);
      function makeLead(offsetX) {
        const startX = offsetX > 0 ? 0.2 : -0.2;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(startX, 0.12, 0),
          new THREE.Vector3(offsetX, 0.12, 0),
          new THREE.Vector3(offsetX, 0.0, 0),
          new THREE.Vector3(offsetX, -0.4, 0),
        ]);
        return new THREE.Mesh(
          new THREE.TubeGeometry(curve, 8, 0.015, 8, false),
          mats.lead
        );
      }
      group.add(makeLead(0.4));
      group.add(makeLead(-0.4));
      group.userData = {
        name: "Diode",
        desc: "1N4148",
        val: "Switching",
        type: "Semiconductor",
      };
      return group;
    };

    const createTrimPot = (val) => {
      const group = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.4, 0.2),
        mats.bluePlastic
      );
      box.position.y = 0.25;
      box.castShadow = true;
      group.add(box);
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      rotor.rotation.x = Math.PI / 2;
      rotor.position.set(0, 0.25, 0.11);
      group.add(rotor);
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.05, 0.02),
        new THREE.MeshBasicMaterial({ color: 0x333333 })
      );
      slot.rotation.z = Math.PI / 4;
      slot.position.set(0, 0.25, 0.14);
      group.add(slot);
      group.userData = {
        name: "Trimpot",
        desc: "Multiturn",
        val: val,
        type: "Control",
      };
      return group;
    };

    const createOLED = () => {
      const group = new THREE.Group();
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.05, 1.0),
        new THREE.MeshStandardMaterial({ color: 0x000066 })
      );
      pcb.position.y = 0.6;
      pcb.castShadow = true;
      group.add(pcb);
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.05, 0.7),
        mats.oled
      );
      bezel.position.y = 0.65;
      group.add(bezel);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.85, 0.6),
        mats.screen
      );
      screen.rotation.x = -Math.PI / 2;
      screen.position.y = 0.68;
      group.add(screen);
      const pinGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8);
      for (let i = 0; i < 4; i++) {
        const pin = new THREE.Mesh(pinGeo, mats.lead);
        pin.position.set((i - 1.5) * 0.2, 0.3, -0.4);
        group.add(pin);
        const pin2 = pin.clone();
        pin2.position.z = 0.4;
        group.add(pin2);
      }
      group.userData = {
        name: "OLED Display",
        desc: '0.96" I2C',
        val: "Screen",
        type: "Output",
      };
      return group;
    };

    const createLED = (colorHex, animatedList) => {
      const group = new THREE.Group();
      const matBulb = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: 0.1,
        transmission: 0.8,
        thickness: 0.2,
        emissive: colorHex,
        emissiveIntensity: 0.5,
      });
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.25, 16),
        matBulb
      );
      cyl.position.y = 0.15;
      group.add(cyl);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        matBulb
      );
      dome.position.y = 0.275;
      group.add(dome);
      const l1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.4),
        mats.lead
      );
      l1.position.set(-0.05, -0.05, 0);
      group.add(l1);
      const l2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.4),
        mats.lead
      );
      l2.position.set(0.05, -0.05, 0);
      group.add(l2);
      group.userData = {
        name: "LED",
        desc: "5mm Diffused",
        val: "Status",
        type: "Diode",
      };
      if (animatedList) animatedList.push({ mesh: matBulb, baseInt: 0.5 });
      return group;
    };

    const createCapacitor = (type, value) => {
      const group = new THREE.Group();
      if (type === "wima") {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.4, 0.15),
          mats.wima
        );
        b.position.y = 0.25;
        b.castShadow = true;
        group.add(b);
        const l1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, 0.5),
          mats.lead
        );
        l1.position.set(-0.2, -0.05, 0);
        group.add(l1);
        const l2 = l1.clone();
        l2.position.set(0.2, -0.05, 0);
        group.add(l2);
        group.userData = {
          name: "Film Capacitor",
          desc: "WIMA MKS2",
          val: value,
          type: "Passive",
        };
      } else {
        const height = 0.6 + Math.random() * 0.4;
        const radius = 0.25;
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, height, 32),
          mats.capElec
        );
        b.position.y = height / 2 + 0.05;
        b.castShadow = true;
        group.add(b);
        const s = new THREE.Mesh(
          new THREE.CylinderGeometry(
            radius + 0.005,
            radius + 0.005,
            height - 0.1,
            32,
            1,
            true,
            0,
            0.6
          ),
          mats.capStripe
        );
        s.position.y = height / 2 + 0.05;
        s.rotation.y = -Math.PI / 2;
        group.add(s);
        const l1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.5),
          mats.lead
        );
        l1.position.set(-0.1, 0.0, 0);
        group.add(l1);
        const l2 = l1.clone();
        l2.position.set(0.1, 0.0, 0);
        group.add(l2);
        group.userData = {
          name: "Elec. Capacitor",
          desc: "Radial Lead",
          val: value,
          type: "Polarized",
        };
      }
      return group;
    };

    const createToggleSwitch = (type) => {
      const group = new THREE.Group();
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.8, 0.5),
        mats.redPlastic
      );
      b.position.y = 0.4;
      b.castShadow = true;
      group.add(b);
      const bushGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 16);
      const bushing = new THREE.Mesh(bushGeo, mats.chrome);
      bushing.position.y = 0.95;
      group.add(bushing);
      const batGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.8, 16);
      batGeo.translate(0, 0.4, 0);
      const bat = new THREE.Mesh(batGeo, mats.chrome);
      bat.position.y = 0.95;
      bat.rotation.z = -0.3;
      group.add(bat);
      const nutGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.05, 6);
      const nut = new THREE.Mesh(nutGeo, mats.chrome);
      nut.position.y = 0.82;
      group.add(nut);
      group.userData = {
        name: "Toggle Switch",
        desc: "SPDT",
        val: type,
        type: "Control",
      };
      return group;
    };

    const createDualGangPot = (label) => {
      const group = new THREE.Group();
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.1, 1.8),
        mats.greenPCB
      );
      pcb.position.y = 0.05;
      pcb.castShadow = true;
      group.add(pcb);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 1.2, 32),
        mats.potBody
      );
      body.position.y = 0.7;
      body.castShadow = true;
      group.add(body);
      const front = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 0.1, 32),
        mats.potMetal
      );
      front.position.y = 1.35;
      group.add(front);
      const bushing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.5, 32),
        mats.potMetal
      );
      bushing.position.y = 1.65;
      group.add(bushing);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 1.5, 32),
        mats.potShaft
      );
      shaft.position.y = 2.4;
      group.add(shaft);

      const shape = new THREE.Shape();
      const radius = 0.6;
      const flutes = 10;
      for (let i = 0; i < flutes * 2; i++) {
        const angle = (i / (flutes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? radius : radius * 0.85;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const knob = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
          steps: 1,
          depth: 0.8,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.05,
          bevelSegments: 2,
        }),
        new THREE.MeshStandardMaterial({
          color: 0x111111,
          roughness: 0.3,
          metalness: 0.1,
        })
      );
      knob.castShadow = true;
      knob.geometry.rotateX(-Math.PI / 2);
      knob.position.y = 3.0;
      group.add(knob);
      const indicator = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.05, 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      indicator.position.set(0, 0.85, 0.3);
      knob.add(indicator);

      for (let i = 0; i < 6; i++) {
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8),
          mats.lead
        );
        const angle = (i % 3) * (Math.PI / 6) - Math.PI / 6;
        const x = Math.cos(angle) * 0.6 * (i < 3 ? 1 : -1);
        const z = Math.sin(angle) * 0.6 * (i < 3 ? 1 : -1);
        pin.position.set(x, -0.2, z);
        group.add(pin);
      }
      group.userData = {
        name: "Potentiometer",
        desc: "Alpha 16mm",
        val: label,
        type: "Control",
      };
      return group;
    };

    const createJack = (type) => {
      const group = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.8, 1.5),
        mats.darkPlastic
      );
      box.position.y = 0.4;
      group.add(box);
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.2, 12),
        mats.chrome
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.4, 0.8);
      group.add(ring);
      group.userData = {
        name: type + " Jack",
        desc: "Neutrik Rean",
        val: type === "DC" ? "9V" : "I/O",
        type: "Connector",
      };
      return group;
    };

    const createGuitarCable = (points, colorHex) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 64, 0.22, 10, false),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 })
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const jGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 16);
      const j1 = new THREE.Mesh(jGeo, mats.chrome);
      j1.position.copy(points[0]);
      j1.lookAt(points[1]);
      j1.rotateX(Math.PI / 2);
      mesh.add(j1);
      const j2 = new THREE.Mesh(jGeo, mats.chrome);
      j2.position.copy(points[points.length - 1]);
      j2.lookAt(points[points.length - 2]);
      j2.rotateX(Math.PI / 2);
      mesh.add(j2);
      return mesh;
    };

    const createRainbowWireBundle = (start, end, count, spread) => {
      const group = new THREE.Group();
      const dist = start.distanceTo(end);
      const h = Math.min(dist * 0.5 + 0.5, 3.0);
      for (let i = 0; i < count; i++) {
        const offset = isNaN(spread) ? 0 : (i - count / 2) * (spread / count);
        const s = new THREE.Vector3(start.x, start.y, start.z + offset);
        const e = new THREE.Vector3(end.x, end.y, end.z + offset);
        const curve = new THREE.CubicBezierCurve3(
          s,
          new THREE.Vector3(s.x, s.y + h, s.z),
          new THREE.Vector3(e.x, e.y + h, e.z),
          e
        );
        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, 0.035, 6, false),
          new THREE.MeshStandardMaterial({
            color: CONFIG.colors.rainbow[i % CONFIG.colors.rainbow.length],
            roughness: 0.4,
          })
        );
        mesh.castShadow = true;
        group.add(mesh);
      }
      return group;
    };

    const createWireBundle = (start, end, count, spread) => {
      const group = new THREE.Group();
      const dist = start.distanceTo(end);
      const h = Math.min(dist * 0.4 + 0.2, 1.5);
      for (let i = 0; i < count; i++) {
        const offset = isNaN(spread) ? 0 : (i - count / 2) * (spread / count);
        const s = new THREE.Vector3(start.x, start.y, start.z + offset);
        const e = new THREE.Vector3(end.x, end.y, end.z + offset);
        const curve = new THREE.CubicBezierCurve3(
          s,
          new THREE.Vector3(s.x, s.y + h, s.z),
          new THREE.Vector3(e.x, e.y + h, e.z),
          e
        );
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, 0.035, 6, false),
          new THREE.MeshStandardMaterial({
            color:
              CONFIG.colors.wireInsulation[
                Math.floor(Math.random() * CONFIG.colors.wireInsulation.length)
              ],
            roughness: 0.4,
          })
        );
        tube.castShadow = true;
        group.add(tube);
      }
      return group;
    };

    // --- CITY SKYSCRAPERS ---
    const createLargeCapacitorTower = (height, radius, color) => {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, height, 32),
        new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.3,
          metalness: 0.1,
        })
      );
      body.position.y = height / 2;
      body.castShadow = true;
      group.add(body);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, 0.1, 32),
        mats.chrome
      );
      cap.position.y = height + 0.05;
      group.add(cap);
      return group;
    };

    const createTO220Skyscraper = () => {
      const group = new THREE.Group();
      const hs = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 3.0, 0.3),
        mats.chrome
      );
      hs.position.y = 1.5;
      hs.castShadow = true;
      group.add(hs);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 1.8, 0.8),
        mats.darkPlastic
      );
      body.position.set(0, 0.9, 0.55);
      body.castShadow = true;
      group.add(body);
      return group;
    };

    const createDIPBlock = (pins) => {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.5, pins * 0.15),
        mats.chip
      );
      body.position.y = 0.25;
      body.castShadow = true;
      group.add(body);
      group.rotation.x = -Math.PI / 2;
      group.position.y = (pins * 0.15) / 2;
      return group;
    };

    const createStarfield = () => {
      const geo = new THREE.BufferGeometry();
      const count = 3000;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count * 3; i++) {
        pos[i] = (Math.random() - 0.5) * 150;
      }
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.1,
          transparent: true,
          opacity: 0.6,
        })
      );
    };

    // --- 5. SCENE SETUP ---
    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    mountRef.current.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020205);
    scene.fog = new THREE.FogExp2(0x050810, 0.015);

    // Add rotating stars directly to scene scope
    const stars = createStarfield();
    scene.add(stars);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 200);
    camera.position.set(0, 10, 10);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(0, 0, 0);
    // Disable autoRotate to prevent sandbox conflicts with manual rotation
    controls.autoRotate = false;
    controls.enableZoom = false;
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight(0x222233, 0.6);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xaaccff, 1.2);
    keyLight.position.set(10, 20, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(4096, 4096);
    scene.add(keyLight);
    const rimLight = new THREE.SpotLight(0xc67d30, 2.0);
    rimLight.position.set(-20, 5, -10);
    rimLight.lookAt(0, 0, 0);
    scene.add(rimLight);
    const fillLight = new THREE.PointLight(0x00d2ff, 0.6, 25);
    fillLight.position.set(0, 8, 5);
    scene.add(fillLight);

    // --- 6. BUILD MEGAPOLIS ---
    // Create master container to guarantee spinning everywhere
    const sceneContainer = new THREE.Group();
    scene.add(sceneContainer);
    sceneContainerRef.current = sceneContainer;

    const buildMegapolis = () => {
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(120, 2, 120),
        mats.wood
      );
      table.position.y = -1.0;
      table.receiveShadow = true;
      sceneContainer.add(table);
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(36, 0.2, 16), mats.pcb);
      pcb.position.y = 0.1;
      pcb.receiveShadow = true;
      sceneContainer.add(pcb);

      // Dual Breadboards
      const board1 = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.35, 4.0),
        mats.breadboard
      );
      board1.position.set(-7, 0.35, 1);
      board1.receiveShadow = true;
      board1.castShadow = true;
      sceneContainer.add(board1);
      const board2 = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.35, 4.0),
        mats.breadboard
      );
      board2.position.set(7, 0.35, 1);
      board2.receiveShadow = true;
      board2.castShadow = true;
      sceneContainer.add(board2);

      const project = new THREE.Group();
      sceneContainer.add(project);
      const localObstacles = [];

      const isOccupied = (x, z, r) =>
        localObstacles.some(
          (obs) => Math.sqrt((x - obs.x) ** 2 + (z - obs.z) ** 2) < r + obs.r
        );

      const add = (obj, x, z, ry = 0) => {
        obj.position.set(x, 0.525, z);
        obj.rotation.y = ry;
        project.add(obj);
        interactablesRef.current.push(obj);
        let r = 0.6;
        if (obj.userData.name.includes("IC")) r = 1.2;
        if (obj.userData.name.includes("Switch")) r = 0.8;
        if (obj.userData.name.includes("OLED")) r = 1.5;
        localObstacles.push({ x, z, r });
      };

      // Left Board
      add(createOLED(), -11.5, 1.0, 0);
      add(createIC("TL072", 8), -8.5, 1.0, 0);
      add(createIC("PT2399", 16), -5.5, 1.0, 0);
      add(createIC("TL074", 14), -2.5, 1.0, 0);
      add(createToggleSwitch("Mode"), -10, -0.5, 0);
      add(createTrimPot("Bias"), -10, 1.5, 0);

      const d1 = createDiode();
      d1.position.set(-6, 0.6, 2.0);
      d1.rotation.y = Math.PI / 2;
      project.add(d1);
      interactablesRef.current.push(d1);
      const d2 = createDiode();
      d2.position.set(-5.5, 0.6, 2.0);
      d2.rotation.y = Math.PI / 2;
      project.add(d2);
      interactablesRef.current.push(d2);

      const colors = [
        ["#a52a2a", "#000", "#f00", "#da0"],
        ["#ff0", "#70f", "#ff0", "#da0"],
        ["#00f", "#888", "#f00", "#da0"],
        ["#f00", "#f00", "#f00", "#da0"],
      ];
      for (let i = 0; i < 3; i++) {
        const r = createResistor(colors[i % colors.length], "10k");
        r.position.set(-4 + i * 1.5, 0.7, 2.2);
        r.rotation.y = (Math.random() - 0.5) * 0.1;
        project.add(r);
        interactablesRef.current.push(r);
        localObstacles.push({ x: -4 + i * 1.5, z: 2.2, r: 0.3 });
      }

      let placed = 0;
      let attempts = 0;
      while (placed < 15 && attempts < 500) {
        attempts++;
        const x = -5 + Math.random() * 10;
        const z =
          Math.random() > 0.5
            ? -0.5 + Math.random() * 0.5
            : 2.0 + Math.random() * 0.5;
        if (isOccupied(x, z, 0.6)) continue;
        const r = createResistor(
          colors[Math.floor(Math.random() * colors.length)],
          "10k"
        );
        r.position.set(x, 0.7, z);
        r.rotation.y =
          Math.random() > 0.7
            ? Math.PI / 2 + (Math.random() - 0.5) * 0.2
            : (Math.random() - 0.5) * 0.2;
        project.add(r);
        interactablesRef.current.push(r);
        localObstacles.push({ x, z, r: 0.6 });
        placed++;
      }

      for (let i = 0; i < 3; i++)
        add(
          createLED(
            CONFIG.colors.ledColors[i % 4],
            animatedComponentsRef.current
          ),
          -5 + i * 1.5,
          -0.5,
          0
        );
      add(createCapacitor("elec", "100uF"), -5, -0.5);
      add(createCapacitor("wima", "100nF"), -2, 1.5);
      add(createCapacitor("wima", "47nF"), 1, 1.5);

      // Right Board
      add(createIC("ATMEGA328", 28), 7, 1.0, 0);
      add(createToggleSwitch("Power"), 5.5, -0.5, 0);
      add(createOLED(), 3, 1.0, 0);
      add(createTrimPot("Contrast"), 11, 2.0, 0);
      add(createCapacitor("elec", "1000uF"), 11.5, -0.5);
      add(createCapacitor("elec", "470uF"), 10.5, -0.5);
      add(createCapacitor("wima", "220nF"), 9, 1.5);

      for (let i = 0; i < 6; i++) {
        const r = createResistor(colors[i % 4], "10k");
        r.position.set(3 + i * 1.2, 0.7, 2.2);
        project.add(r);
        interactablesRef.current.push(r);
      }

      for (let i = 0; i < 20; i++) {
        const x = 2 + Math.random() * 10;
        const z =
          Math.random() > 0.5
            ? -0.5 + Math.random() * 0.5
            : 2 + Math.random() * 0.5;
        if (!isOccupied(x, z, 0.6)) {
          const r = createResistor(
            colors[Math.floor(Math.random() * 4)],
            "10k"
          );
          r.position.set(x, 0.7, z);
          r.rotation.y = (Math.random() - 0.5) * 0.2;
          project.add(r);
          interactablesRef.current.push(r);
          localObstacles.push({ x, z, r: 0.6 });
        }
      }

      for (let i = 0; i < 5; i++) {
        let lx = 3 + i * 2;
        if (lx > 6 && lx < 8) lx += 1.5;
        add(
          createLED(
            CONFIG.colors.ledColors[(i + 2) % 4],
            animatedComponentsRef.current
          ),
          lx,
          -0.5,
          0
        );
      }

      // Pots
      ["GAIN", "TONE", "VOL", "MIX"].forEach((lbl, i) => {
        const p = createDualGangPot(lbl);
        p.position.set(-4 + i * 2.8, 0.2, 6);
        project.add(p);
        interactablesRef.current.push(p);
      });

      // Jacks
      const jIn = createJack("Audio");
      jIn.position.set(8, 0.2, -3);
      jIn.rotation.y = -Math.PI / 2;
      const jOut = createJack("Audio");
      jOut.position.set(-8, 0.2, -3);
      jOut.rotation.y = Math.PI / 2;
      const jDC = createJack("DC");
      jDC.position.set(0, 0.2, -6);
      project.add(jIn, jOut, jDC);
      interactablesRef.current.push(jIn, jOut, jDC);

      // --- PERFECT JUMPER WIRES ---
      // Big Data Bus
      project.add(
        createRainbowWireBundle(
          new THREE.Vector3(-2, 0.525, 1.0),
          new THREE.Vector3(2, 0.525, 1.0),
          10,
          1.5
        )
      );

      // Exact small structured hops
      for (let i = 0; i < 30; i++) {
        const boardX =
          Math.random() > 0.5
            ? -12 + Math.random() * 10
            : 2 + Math.random() * 10;
        const rx1 = Math.floor(boardX * 5) / 5;
        const len = 0.6 + Math.floor(Math.random() * 3) * 0.2; // Perfect grid spacing

        // Vertical jumps
        project.add(
          createWireBundle(
            new THREE.Vector3(rx1, 0.525, -0.6),
            new THREE.Vector3(rx1, 0.525, 0.6),
            1,
            0
          )
        );
        project.add(
          createWireBundle(
            new THREE.Vector3(rx1, 0.525, 2.6),
            new THREE.Vector3(rx1, 0.525, 1.4),
            1,
            0
          )
        );

        // Horizontal jumps
        if (Math.random() > 0.6) {
          const zRow = Math.random() > 0.5 ? 0.6 : 1.4;
          project.add(
            createWireBundle(
              new THREE.Vector3(rx1, 0.525, zRow),
              new THREE.Vector3(rx1 + len, 0.525, zRow),
              1,
              0
            )
          );
        }
      }

      // --- GUITAR CABLES ON BENCH ---
      const tweedCable = createGuitarCable(
        [
          new THREE.Vector3(-30, 0.25, -15),
          new THREE.Vector3(-18, 0.25, -5),
          new THREE.Vector3(-20, 0.25, 25),
          new THREE.Vector3(-5, 0.25, 28),
          new THREE.Vector3(20, 0.25, 15),
          new THREE.Vector3(25, 0.25, -10),
        ],
        0xccaa44
      );
      sceneContainer.add(tweedCable);

      const blackCable = createGuitarCable(
        [
          new THREE.Vector3(-25, 0.25, 10),
          new THREE.Vector3(-15, 0.25, 20),
          new THREE.Vector3(10, 0.25, 35),
          new THREE.Vector3(30, 0.25, 5),
        ],
        0x111111
      );
      sceneContainer.add(blackCable);

      // --- CITY BACKGROUND ---
      const cityGroup = new THREE.Group();
      for (let i = 0; i < 80; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 25 + Math.random() * 30;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        let building;
        const type = Math.random();
        if (type < 0.4)
          building = createLargeCapacitorTower(
            4 + Math.random() * 6,
            1 + Math.random() * 1.5,
            Math.random() > 0.5 ? 0x111111 : 0x2233cc
          );
        else if (type < 0.7) {
          building = createTO220Skyscraper();
          building.rotation.y = Math.random() * Math.PI;
        } else {
          building = createDIPBlock(20 + Math.floor(Math.random() * 20) * 2);
          building.rotation.y = Math.random() * Math.PI;
        }
        building.position.set(x, -1.0, z);
        cityGroup.add(building);
      }
      sceneContainer.add(cityGroup);
    };

    buildMegapolis();

    // --- EVENT HANDLERS ---
    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth || window.innerWidth;
      const h = mountRef.current.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(mountRef.current);

    const handlePointerDown = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycasterRef.current.setFromCamera(mouseRef.current, camera);
      const intersects = raycasterRef.current.intersectObjects(
        interactablesRef.current,
        true
      );

      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj.parent && !interactablesRef.current.includes(obj))
          obj = obj.parent;
        setSelectedComponent({
          name: String(obj.userData.name || "Component"),
          desc: String(obj.userData.desc || "Standard part."),
          val: String(obj.userData.val || "N/A"),
          type: String(obj.userData.type || "N/A"),
        });
      } else {
        setSelectedComponent(null);
      }
    };

    const handlePointerMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycasterRef.current.setFromCamera(mouseRef.current, camera);
      const intersects = raycasterRef.current.intersectObjects(
        interactablesRef.current,
        true
      );

      if (intersects.length > 0) {
        let obj = intersects[0].object;
        while (obj.parent && !interactablesRef.current.includes(obj))
          obj = obj.parent;
        setHoveredLabel(String(obj.userData.name || ""));
        document.body.style.cursor = "pointer";
      } else {
        setHoveredLabel(null);
        document.body.style.cursor = "grab";
      }
    };

    const canvas = renderer.domElement;
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);

    // --- ANIMATION LOOP ---
    const clock = new THREE.Clock();
    let frameId;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime() * 1000;
      controls.update();

      animatedComponentsRef.current.forEach((comp) => {
        comp.mesh.emissiveIntensity =
          comp.baseInt + Math.sin(time * 0.005) * 0.3;
      });

      // Guaranteed Manual Spin
      if (sceneContainerRef.current) {
        sceneContainerRef.current.rotation.y -= 0.002;
      }
      stars.rotation.y -= 0.0005;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      if (mountRef.current) mountRef.current.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className="bg-[#050505] w-full h-screen text-white overflow-hidden font-sans"
      style={{ width: "100%", height: "100vh", fontFamily: "inherit" }}
    >
      {/* 3D HERO BANNER */}
      <section className="relative w-full h-full overflow-hidden border-b border-gray-800">
        {/* 3D Canvas Mount - Active Immediately */}
        <div
          ref={mountRef}
          className="absolute inset-0 z-0 bg-[#020205] cursor-grab active:cursor-grabbing"
          style={{ width: "100%", height: "100%" }}
        />

        {/* Hover Label */}
        {hoveredLabel && (
          <div
            className="absolute pointer-events-none z-20 px-3 py-1 bg-[#c67d30]/10 border-b-2 border-[#c67d30] text-[#c67d30] text-xs font-mono font-bold tracking-wider backdrop-blur-sm"
            style={{
              left: "50%",
              top: "10%",
              transform: "translateX(-50%)",
              boxShadow: "0 0 10px rgba(198, 125, 48, 0.2)",
            }}
          >
            {hoveredLabel}
          </div>
        )}

        {/* Hero Overlay */}
        <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-[#050505] via-transparent to-transparent flex flex-col justify-end pb-20 px-6 md:px-20">
          <div className="max-w-4xl mx-auto w-full pointer-events-auto">
            <div className="mb-4 inline-block px-3 py-1 border border-[#c67d30]/50 rounded-full bg-[#c67d30]/10 backdrop-blur-md">
              <span className="text-[#c67d30] text-xs font-bold tracking-widest uppercase">
                Member Exclusive
              </span>
            </div>
            <h1 className="text-5xl md:text-8xl font-black tracking-tighter text-white mb-2 drop-shadow-2xl">
              JOIN{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c67d30] to-yellow-200">
                MOD CLUB.
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 font-light max-w-2xl mb-8">
              The Ultimate Subscription for Pedal Builders. New Circuits.
              Exclusive Gear. Monthly Mojo.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href={JOIN_URL}
                target="_top"
                className="inline-block bg-[#c67d30] text-black px-8 py-4 font-bold tracking-widest hover:bg-white transition-colors duration-300 clip-corner-btn shadow-[0_0_15px_rgba(198,125,48,0.3)] uppercase text-center"
              >
                JOIN NOW • $39/MO
              </a>
            </div>
          </div>
        </div>

        {/* HUD - Component Details Overlay */}
        {selectedComponent && (
          <div className="absolute top-20 right-6 md:right-20 w-80 bg-black/90 backdrop-blur-xl border border-gray-700 p-6 z-20 rounded-lg shadow-2xl pointer-events-auto">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-[#c67d30] font-mono text-sm tracking-wider uppercase">
                Component Data
              </h3>
              <button
                onClick={() => setSelectedComponent(null)}
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <h2 className="text-2xl font-bold mb-2 uppercase">
              {String(selectedComponent.name || "")}
            </h2>
            <div className="h-0.5 w-full bg-gradient-to-r from-[#c67d30] to-transparent mb-4" />
            <p className="text-gray-300 text-sm leading-relaxed mb-3">
              {String(
                selectedComponent.desc ||
                  "Standard Component from the MOD CLUB vault."
              )}
            </p>
            <p className="text-gray-500 text-xs font-mono uppercase tracking-widest">
              Value: {String(selectedComponent.val || "")} • Type:{" "}
              {String(selectedComponent.type || "")}
            </p>
          </div>
        )}
      </section>

      <style>{`
        .clip-corner-btn {
          clip-path: polygon(0 0, 100% 0, 100% 70%, 90% 100%, 0 100%);
        }
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #0a0a0a;
        }
        ::-webkit-scrollbar-thumb {
          background: #333;
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
}
