import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const canvas = document.querySelector("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05060b, 0.028);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
camera.position.set(0, 0.2, 14.5);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  1.05,
  0.55,
  0.82
);
composer.addPass(bloom);

const ambient = new THREE.AmbientLight(0x8db8ff, 0.35);
scene.add(ambient);

const cyanKey = new THREE.PointLight(0x57d8ff, 2.6, 60, 2);
cyanKey.position.set(5, 4, 8);
scene.add(cyanKey);

const mintFill = new THREE.PointLight(0x59ffc8, 2.3, 48, 2);
mintFill.position.set(-6, -2, 3);
scene.add(mintFill);

const warmRim = new THREE.PointLight(0xffca7d, 1.35, 46, 2);
warmRim.position.set(0, 5, -5);
scene.add(warmRim);

const aiGroup = new THREE.Group();
scene.add(aiGroup);

const nodeCount = 140;
const nodePositions = [];
const nodeGeometry = new THREE.SphereGeometry(0.045, 10, 10);
const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0x8fe6ff });

for (let i = 0; i < nodeCount; i += 1) {
  const r = 5.2 * Math.sqrt(Math.random());
  const a = Math.random() * Math.PI * 2;
  const z = (Math.random() - 0.5) * 5.6;
  const x = Math.cos(a) * r;
  const y = Math.sin(a) * r * 0.65;

  const node = new THREE.Mesh(nodeGeometry, nodeMaterial.clone());
  node.position.set(x, y, z);
  node.material.color.setHex(Math.random() > 0.83 ? 0x59ffc8 : 0x82dbff);
  node.material.transparent = true;
  node.material.opacity = 0.78;
  node.scale.setScalar(0.9 + Math.random() * 1.5);

  aiGroup.add(node);
  nodePositions.push(node.position.clone());
}

const edgePositions = [];
for (let i = 0; i < nodeCount; i += 1) {
  const a = nodePositions[i];
  for (let j = i + 1; j < nodeCount; j += 1) {
    const b = nodePositions[j];
    const d = a.distanceTo(b);
    if (d < 1.55 && Math.random() > 0.36) {
      edgePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
}

const edgeGeometry = new THREE.BufferGeometry();
edgeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(edgePositions, 3));
const edgeMaterial = new THREE.LineBasicMaterial({
  color: 0x5cbfff,
  transparent: true,
  opacity: 0.22,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const edgeLines = new THREE.LineSegments(edgeGeometry, edgeMaterial);
aiGroup.add(edgeLines);

const pulseRings = [];
for (let i = 0; i < 6; i += 1) {
  const g = new THREE.TorusGeometry(1.1 + i * 0.48, 0.018, 10, 120);
  const m = new THREE.MeshBasicMaterial({
    color: i % 2 === 0 ? 0x57d8ff : 0x59ffc8,
    transparent: true,
    opacity: 0.18,
  });
  const ring = new THREE.Mesh(g, m);
  ring.rotation.x = Math.PI * (0.47 + i * 0.01);
  ring.rotation.y = i * 0.4;
  ring.position.z = -1.2 - i * 0.3;
  aiGroup.add(ring);
  pulseRings.push(ring);
}

const tokenCount = 1100;
const tokenGeometry = new THREE.BufferGeometry();
const tokenPositions = new Float32Array(tokenCount * 3);
const tokenLife = new Float32Array(tokenCount);
const tokenVelocity = new Float32Array(tokenCount);

function resetToken(i, spread = 1) {
  const idx = i * 3;
  tokenPositions[idx] = (Math.random() - 0.5) * 11 * spread;
  tokenPositions[idx + 1] = (Math.random() - 0.5) * 5 * spread;
  tokenPositions[idx + 2] = -35 - Math.random() * 42;
  tokenLife[i] = Math.random();
  tokenVelocity[i] = 0.055 + Math.random() * 0.08;
}

for (let i = 0; i < tokenCount; i += 1) {
  resetToken(i, 2.8);
}

tokenGeometry.setAttribute("position", new THREE.BufferAttribute(tokenPositions, 3));
const tokenMaterial = new THREE.PointsMaterial({
  color: 0x98e9ff,
  size: 0.045,
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const tokenField = new THREE.Points(tokenGeometry, tokenMaterial);
scene.add(tokenField);

const agentConfigs = [
  { name: "Scout", color: 0x57d8ff, laneX: -4.2, laneY: 1.7, stageIndex: 1 },
  { name: "Planner", color: 0x8f7dff, laneX: -1.5, laneY: 2.2, stageIndex: 2 },
  { name: "Guardian", color: 0x59ffc8, laneX: 1.6, laneY: -1.8, stageIndex: 3 },
  { name: "Growth", color: 0xffca7d, laneX: 4.2, laneY: -1.1, stageIndex: 4 },
];

function resetAgentParticle(stream, i, spread = 1) {
  const idx = i * 3;
  stream.positions[idx] = stream.config.laneX + (Math.random() - 0.5) * 2.1 * spread;
  stream.positions[idx + 1] = stream.config.laneY + (Math.random() - 0.5) * 1.6 * spread;
  stream.positions[idx + 2] = -42 - Math.random() * 42;
  stream.speed[i] = 0.07 + Math.random() * 0.09;
  stream.seed[i] = Math.random() * Math.PI * 2;
}

const agentStreams = agentConfigs.map((config) => {
  const count = 220;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const seed = new Float32Array(count);

  const stream = { config, count, geometry, positions, speed, seed };
  for (let i = 0; i < count; i += 1) {
    resetAgentParticle(stream, i, 2.2);
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: config.color,
    size: 0.06,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  scene.add(points);

  stream.material = material;
  stream.points = points;
  return stream;
});

const coreGeometry = new THREE.IcosahedronGeometry(1.35, 2);
const coreMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x63e4ff,
  roughness: 0.08,
  metalness: 0.28,
  transmission: 0.35,
  thickness: 0.9,
  clearcoat: 1,
  clearcoatRoughness: 0.13,
  emissive: 0x0a3c52,
  emissiveIntensity: 0.48,
});
const core = new THREE.Mesh(coreGeometry, coreMaterial);
core.position.set(0, 0.2, -0.6);
aiGroup.add(core);

const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(2.2, 1),
  new THREE.MeshBasicMaterial({ color: 0x59ffc8, wireframe: true, transparent: true, opacity: 0.2 })
);
shell.position.copy(core.position);
aiGroup.add(shell);

const stars = new THREE.BufferGeometry();
const starCount = 1800;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i += 1) {
  starPos[i * 3] = (Math.random() - 0.5) * 110;
  starPos[i * 3 + 1] = (Math.random() - 0.5) * 65;
  starPos[i * 3 + 2] = -Math.random() * 95;
}
stars.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xc8e8ff,
  size: 0.04,
  opacity: 0.4,
  transparent: true,
  depthWrite: false,
});
const starField = new THREE.Points(stars, starMat);
scene.add(starField);

let mouseX = 0;
let mouseY = 0;
window.addEventListener("mousemove", (e) => {
  mouseX = e.clientX / window.innerWidth - 0.5;
  mouseY = e.clientY / window.innerHeight - 0.5;
});

const scrollState = { target: 0, current: 0 };
const maxScroll = () => document.body.scrollHeight - window.innerHeight;
window.addEventListener("scroll", () => {
  scrollState.target = Math.min(1, Math.max(0, window.scrollY / Math.max(1, maxScroll())));
});

const sectionIds = [
  "hero",
  "platform",
  "orbits",
  "use-cases",
  "products",
  "proof",
  "faq",
  "contact",
];
let sectionCenters = [0.06, 0.16, 0.28, 0.4, 0.54, 0.68, 0.82, 0.93];
const stageDefinitions = [
  { title: "Discover", text: "AI powered OS for growing organisations.", camZ: 14.8, camY: 0.15, bloom: 0.9 },
  { title: "Platform", text: "Automation, intelligence, security, and scale.", camZ: 12.7, camY: 0.55, bloom: 0.98 },
  { title: "Command", text: "Unified control with actionable live insights.", camZ: 10.2, camY: 1.0, bloom: 1.05 },
  { title: "Use Cases", text: "Purpose-built flows for schools, businesses, and clinics.", camZ: 8.95, camY: 1.26, bloom: 1.1 },
  { title: "Products", text: "Explore Gurukul Genius, EasyBiz OS, and CarePulse OS.", camZ: 8.3, camY: 1.42, bloom: 1.13 },
  { title: "Proof", text: "Measured outcomes across operations and growth.", camZ: 7.75, camY: 1.58, bloom: 1.16 },
  { title: "FAQ", text: "Clarity on rollout, migration, and expansion.", camZ: 7.15, camY: 1.75, bloom: 1.2 },
  { title: "Book Demo", text: "Tell us your use case and preferred contact time.", camZ: 6.8, camY: 1.92, bloom: 1.24 },
];
const stageHudTitle = document.querySelector("#stageTitle");
const stageHudText = document.querySelector("#stageText");
const stageMeter = document.querySelector("#stageMeter");
const sectionNodes = sectionIds.map((id) => document.querySelector(`#${id}`));
const kineticWords = document.querySelectorAll(".kinetic");
let activeStage = -1;

function getClosestStage(progress) {
  let closest = 0;
  let delta = Number.POSITIVE_INFINITY;
  for (let i = 0; i < sectionCenters.length; i += 1) {
    const d = Math.abs(progress - sectionCenters[i]);
    if (d < delta) {
      delta = d;
      closest = i;
    }
  }
  return closest;
}

function updateStageUI(stageIndex) {
  if (stageIndex === activeStage) {
    return;
  }
  activeStage = stageIndex;
  const stage = stageDefinitions[stageIndex];
  if (stageHudTitle) {
    stageHudTitle.textContent = stage.title;
  }
  if (stageHudText) {
    stageHudText.textContent = stage.text;
  }
  if (stageMeter) {
    const width = ((stageIndex + 1) / stageDefinitions.length) * 100;
    stageMeter.style.width = `${width.toFixed(1)}%`;
  }

  document.body.dataset.stage = String(stageIndex);
  sectionNodes.forEach((section, index) => {
    if (!section) {
      return;
    }
    section.classList.toggle("is-active", index === stageIndex);
  });

  kineticWords.forEach((word, index) => {
    const emphasis = index === stageIndex % kineticWords.length;
    word.style.opacity = emphasis ? "1" : "0.72";
    word.style.transform = emphasis ? "translateY(-2px) scale(1.03)" : "translateY(0) scale(1)";
  });
}
function updateSectionCenters() {
  const max = Math.max(1, maxScroll());
  sectionCenters = sectionIds.map((id, index) => {
    const el = document.querySelector(`#${id}`);
    if (!el) {
      return 0.1 + index * 0.18;
    }
    const center = el.offsetTop + el.offsetHeight * 0.35;
    return Math.min(0.96, Math.max(0.03, center / max));
  });
}
updateSectionCenters();
updateStageUI(0);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);
  updateSectionCenters();
});

const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  scrollState.current += (scrollState.target - scrollState.current) * 0.05;

  const p = scrollState.current;
  const stageIndex = getClosestStage(p);
  const stage = stageDefinitions[stageIndex];
  updateStageUI(stageIndex);

  camera.position.z += (stage.camZ - camera.position.z) * 0.045;
  camera.position.y += (stage.camY - camera.position.y) * 0.05;
  camera.position.x += (mouseX * 1.15 - camera.position.x) * 0.04;

  aiGroup.rotation.y += (mouseX * 0.85 + p * 1.6 - aiGroup.rotation.y) * 0.03;
  aiGroup.rotation.x += (-mouseY * 0.44 - aiGroup.rotation.x) * 0.03;
  aiGroup.position.y = Math.sin(t * 0.35) * 0.24 - p * 0.45 - stageIndex * 0.06;

  core.rotation.x += 0.003;
  core.rotation.y += 0.004;
  core.scale.setScalar(1 + Math.sin(t * 1.8) * 0.035);

  shell.rotation.x -= 0.0016;
  shell.rotation.y += 0.0022;
  shell.rotation.z += 0.0014;

  pulseRings.forEach((ring, i) => {
    ring.rotation.z += 0.0015 + i * 0.0002;
    ring.material.opacity = 0.08 + (Math.sin(t * 1.8 + i) + 1) * 0.08;
    ring.scale.setScalar(1 + Math.sin(t * 1.2 + i * 0.7) * 0.04);
  });

  const posAttr = tokenGeometry.getAttribute("position");
  for (let i = 0; i < tokenCount; i += 1) {
    const idx = i * 3;
    tokenLife[i] += 0.006;

    tokenPositions[idx + 2] += tokenVelocity[i] + p * 0.04;
    tokenPositions[idx] += Math.sin(t * 0.6 + i * 0.03) * 0.0025;
    tokenPositions[idx + 1] += Math.cos(t * 0.8 + i * 0.018) * 0.0019;

    const focus = 1 - Math.min(1, Math.abs(tokenPositions[idx + 2] + 1.2) / 7.5);
    tokenPositions[idx] *= 0.9989 + focus * 0.0008;
    tokenPositions[idx + 1] *= 0.9987 + focus * 0.0009;

    if (tokenPositions[idx + 2] > 10) {
      resetToken(i, 1.4);
    }
  }
  posAttr.needsUpdate = true;

  agentStreams.forEach((stream, streamIndex) => {
    const posAttrStream = stream.geometry.getAttribute("position");
    const stageCenter = sectionCenters[stream.config.stageIndex] ?? (0.2 + streamIndex * 0.16);
    const nextCenter =
      sectionCenters[Math.min(sectionCenters.length - 1, stream.config.stageIndex + 1)] ??
      Math.min(0.95, stageCenter + 0.18);
    const stageFocus = Math.max(0, 1 - Math.abs(p - stageCenter) * 5.5);
    const handoffCenter = (stageCenter + nextCenter) * 0.5;
    const handoffPulse = Math.max(0, 1 - Math.abs(p - handoffCenter) * 11.5);

    stream.material.opacity = 0.15 + stageFocus * 0.58 + handoffPulse * 0.18;
    stream.material.size = 0.045 + stageFocus * 0.03 + handoffPulse * 0.01;

    for (let i = 0; i < stream.count; i += 1) {
      const idx = i * 3;
      const travelBoost = 1 + stageFocus * 1.2 + handoffPulse * 0.7;
      const z = stream.positions[idx + 2];
      stream.positions[idx + 2] += stream.speed[i] * travelBoost + p * 0.03;

      const laneShift = Math.sin(t * 0.6 + stream.seed[i]) * 0.24;
      const targetX = stream.config.laneX + laneShift;
      const targetY = stream.config.laneY + Math.cos(t * 1.1 + stream.seed[i]) * 0.36;
      stream.positions[idx] += (targetX - stream.positions[idx]) * (0.012 + stageFocus * 0.008);
      stream.positions[idx + 1] += (targetY - stream.positions[idx + 1]) * (0.012 + stageFocus * 0.009);

      const convergence = 1 - Math.min(1, Math.abs(z + 1.8) / 8.5);
      stream.positions[idx] *= 1 - convergence * (0.002 + stageFocus * 0.005 + handoffPulse * 0.003);
      stream.positions[idx + 1] *= 1 - convergence * (0.002 + stageFocus * 0.004);

      if (stream.positions[idx + 2] > 13) {
        resetAgentParticle(stream, i, 1.2);
      }
    }
    posAttrStream.needsUpdate = true;
  });

  edgeMaterial.opacity = 0.12 + Math.sin(t * 1.3) * 0.05;
  tokenMaterial.opacity = 0.56 + Math.sin(t * 1.7) * 0.16;
  tokenMaterial.size = 0.042 + stageIndex * 0.002 + Math.sin(t * 0.9) * 0.002;

  starField.rotation.y = t * 0.006 + p * 0.06;
  starField.position.y = Math.sin(t * 0.18) * 0.45;

  cyanKey.intensity = 2.3 + Math.sin(t * 0.9) * 0.35;
  mintFill.intensity = 2.1 + Math.cos(t * 1.1) * 0.3;
  bloom.strength += (stage.bloom - bloom.strength) * 0.05;
  bloom.strength += Math.sin(t * 0.75) * 0.04;

  composer.render();
  requestAnimationFrame(animate);
}
animate();

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  },
  { threshold: 0.17 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

const counters = document.querySelectorAll("[data-count]");
const counterObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      const el = entry.target;
      const target = Number(el.dataset.count || 0);
      const duration = 1300;
      const start = performance.now();
      const decimals = target % 1 === 0 ? 0 : 2;

      const step = (time) => {
        const progress = Math.min(1, (time - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;

        if (target === 99.99) {
          el.textContent = `${value.toFixed(2)}%`;
        } else if (target < 10) {
          el.textContent = `${value.toFixed(1)}x`;
        } else {
          el.textContent = `${value.toFixed(decimals)}%`;
        }

        if (progress < 1) {
          requestAnimationFrame(step);
        }
      };

      requestAnimationFrame(step);
      obs.unobserve(el);
    });
  },
  { threshold: 0.5 }
);
counters.forEach((counter) => counterObserver.observe(counter));

const cursor = document.querySelector("#cursor");
window.addEventListener("mousemove", (e) => {
  if (!cursor) {
    return;
  }

  cursor.style.left = `${e.clientX}px`;
  cursor.style.top = `${e.clientY}px`;
});

document.querySelectorAll("a, button, .tilt-card").forEach((el) => {
  el.addEventListener("mouseenter", () => cursor && cursor.classList.add("active"));
  el.addEventListener("mouseleave", () => cursor && cursor.classList.remove("active"));
});

const cards = document.querySelectorAll(".tilt-card");
cards.forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "rotateX(0deg) rotateY(0deg)";
  });
});

const leadForm = document.querySelector("#leadForm");
const leadFormStatus = document.querySelector("#leadFormStatus");
if (leadForm) {
  const dateInput = leadForm.querySelector('input[name="preferred_contact_date"]');
  const timeInput = leadForm.querySelector('input[name="preferred_contact_time"]');

  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const currentTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  if (dateInput && !dateInput.value) {
    dateInput.value = today;
  }
  if (timeInput && !timeInput.value) {
    timeInput.value = currentTime;
  }

  const bindPickerOpen = (input) => {
    if (!input) {
      return;
    }
    const openPicker = () => {
      if (typeof input.showPicker === "function") {
        input.showPicker();
      }
    };
    input.addEventListener("focus", openPicker);
    input.addEventListener("click", openPicker);
  };

  bindPickerOpen(dateInput);
  bindPickerOpen(timeInput);

  leadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (leadFormStatus) {
      leadFormStatus.textContent = "Submitting...";
    }

    const formData = new FormData(leadForm);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const contentType = response.headers.get("content-type") || "";
      let data = null;
      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(
          response.status === 404 || text.includes("<!DOCTYPE")
            ? "Lead API not reachable. Start with: npm install && npm start"
            : "Unexpected server response while submitting form."
        );
      }

      if (!response.ok || !data?.ok) {
        throw new Error(data?.message || "Submission failed");
      }

      if (leadFormStatus) {
        leadFormStatus.textContent = data?.message || "Submitted successfully.";
      }
      leadForm.reset();
    } catch (error) {
      if (leadFormStatus) {
        leadFormStatus.textContent = error.message || "Failed to submit request.";
      }
    }
  });
}

const loader = document.querySelector("#loader");
window.addEventListener("load", () => {
  updateSectionCenters();
  setTimeout(() => loader && loader.classList.add("hidden"), 650);
});

try {
  const sidKey = "ev_session_id";
  const sentKey = `ev_visit_sent_${window.location.pathname}`;
  let sessionId = sessionStorage.getItem(sidKey);
  if (!sessionId) {
    sessionId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    sessionStorage.setItem(sidKey, sessionId);
  }

  if (!sessionStorage.getItem(sentKey)) {
    fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        path: window.location.pathname
      })
    }).catch(() => {});
    sessionStorage.setItem(sentKey, "1");
  }
} catch {
  // Ignore visit tracking errors in restricted browsing contexts.
}
