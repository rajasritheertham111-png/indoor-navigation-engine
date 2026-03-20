document.addEventListener('DOMContentLoaded', () => {

    /* --- 0. SPA Tab Navigation Logic --- */
    function initTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const modules = document.querySelectorAll('.module-section');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                modules.forEach(m => {
                    m.classList.remove('active-module');
                    m.classList.add('hidden-section');
                });

                btn.classList.add('active');
                const targetId = btn.getAttribute('data-target');
                const targetModule = document.getElementById(targetId);

                if (targetModule) {
                    targetModule.classList.remove('hidden-section');
                    targetModule.classList.add('active-module');
                    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
                }
            });
        });
    }
    initTabs();

    /* --- 1. Scrollytelling Transitions --- */
    function initScrollytelling() {
        const scrollNodes = document.querySelectorAll('.scroll-step');
        const scrollObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });
        scrollNodes.forEach(n => scrollObserver.observe(n));
    }
    initScrollytelling();

    /* --- 2. Interactive 3D Multi-Floor Builder (AR/VR Mode) --- */
    function initPathFinder() {
        const container = document.getElementById('building3DContainer');
        if (!container || typeof THREE === 'undefined') return;

        const startSelect = document.getElementById('startNode');
        const endSelect = document.getElementById('endNode');
        const calcBtn = document.getElementById('calcRouteBtn');
        const distVal = document.getElementById('routeDistVal');
        const timeVal = document.getElementById('routeTimeVal');

        // Scene Setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#030509');

        const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 1000);
        camera.position.set(-20, 22, 28);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(renderer.domElement);

        const controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.target.set(0, 4.5, 0);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        scene.add(ambientLight);
        const dirLight = new THREE.DirectionalLight(0x00ff88, 0.6);
        dirLight.position.set(10, 20, 10);
        scene.add(dirLight);

        // Data Structure (4 Floors)
        const nodes = {
            // Ground Floor (y=0)
            G1: { x: -6, y: 0, z: 4, label: "Reception" },
            G2: { x: -6, y: 0, z: -4, label: "Cafe" },
            G3: { x: 0, y: 0, z: 4, label: "Security" },
            G4: { x: 0, y: 0, z: -2, label: "Elevator-G" },
            G5: { x: 6, y: 0, z: 4, label: "Atrium" },

            // First Floor (y=3)
            F1: { x: 0, y: 3, z: -2, label: "Elevator-1" },
            F2: { x: -6, y: 3, z: 4, label: "HR Dept" },
            F3: { x: -6, y: 3, z: -4, label: "Conf. Room A" },
            F4: { x: 6, y: 3, z: 4, label: "Marketing" },
            F5: { x: 6, y: 3, z: -4, label: "Restrooms" },

            // Second Floor (y=6)
            S1: { x: 0, y: 6, z: -2, label: "Elevator-2" },
            S2: { x: -6, y: 6, z: 4, label: "R&D Lab" },
            S3: { x: 6, y: 6, z: 4, label: "Datacenter" },
            S4: { x: 6, y: 6, z: -4, label: "QA Testing" },
            S5: { x: -6, y: 6, z: -4, label: "Break Room" },

            // Third Floor (y=9)
            T1: { x: 0, y: 9, z: -2, label: "Elevator-3" },
            T2: { x: 6, y: 9, z: 4, label: "Exec Suite" },
            T3: { x: 6, y: 9, z: -4, label: "Boardroom" },
            T4: { x: -6, y: 9, z: 4, label: "Legal Dept" },
            T5: { x: -6, y: 9, z: -4, label: "Roof Access" }
        };

        const edges = [
            // Ground Connections
            { a: 'G1', b: 'G3' }, { a: 'G1', b: 'G2' }, { a: 'G3', b: 'G5' }, { a: 'G3', b: 'G4' },
            // First Connections
            { a: 'F1', b: 'F2' }, { a: 'F1', b: 'F4' }, { a: 'F2', b: 'F3' }, { a: 'F4', b: 'F5' },
            // Second Connections
            { a: 'S1', b: 'S2' }, { a: 'S1', b: 'S3' }, { a: 'S2', b: 'S5' }, { a: 'S3', b: 'S4' },
            // Third Connections
            { a: 'T1', b: 'T2' }, { a: 'T1', b: 'T4' }, { a: 'T2', b: 'T3' }, { a: 'T4', b: 'T5' },
            // Dynamic Lift Connections across floors
            { a: 'G4', b: 'F1', isElevator: true },
            { a: 'F1', b: 'S1', isElevator: true },
            { a: 'S1', b: 'T1', isElevator: true }
        ];

        // Draw Building Floors
        function createFloor(yPos, color) {
            const geom = new THREE.PlaneGeometry(18, 14);
            const mat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false });
            const mesh = new THREE.Mesh(geom, mat);
            mesh.rotation.x = Math.PI / 2;
            mesh.position.y = yPos;
            const edgesGeo = new THREE.EdgesGeometry(geom);
            const edgesMat = new THREE.LineBasicMaterial({ color: color, opacity: 0.3, transparent: true });
            const line = new THREE.LineSegments(edgesGeo, edgesMat);
            line.rotation.x = Math.PI / 2;
            line.position.y = yPos;
            scene.add(mesh);
            scene.add(line);
        }
        createFloor(0, 0x0044aa); // Ground
        createFloor(3, 0xff2a55); // First Floor
        createFloor(6, 0xccff00); // Second Floor
        createFloor(9, 0x00ff88); // Third Floor

        // Draw Nodes (Rooms)
        const nodeMeshes = {};
        for (let key in nodes) {
            const n = nodes[key];
            const isElevator = key.includes('1') && !key.includes('G1') || key === 'G4';

            // Box
            const g = new THREE.BoxGeometry(1.5, Math.max(0.2, isElevator ? 3 : 0.6), 1.5);
            const m = new THREE.MeshBasicMaterial({ color: isElevator ? 0xccff00 : 0x0044aa, transparent: true, opacity: 0.2 });
            const mesh = new THREE.Mesh(g, m);
            mesh.position.set(n.x, n.y + (isElevator && key === 'G4' ? 1.5 : 0.3), n.z);
            scene.add(mesh);

            // Outline
            const eg = new THREE.EdgesGeometry(g);
            const em = new THREE.LineBasicMaterial({ color: isElevator ? 0xccff00 : 0x00ff88 });
            const line = new THREE.LineSegments(eg, em);
            line.position.copy(mesh.position);
            scene.add(line);

            // Label Sprite
            const c = document.createElement('canvas'); c.width = 128; c.height = 32;
            const cx = c.getContext('2d');
            cx.fillStyle = '#fff'; cx.font = '16px Inter'; cx.textAlign = 'center';
            cx.fillText(n.label, 64, 20);
            const tex = new THREE.CanvasTexture(c);
            const sMat = new THREE.SpriteMaterial({ map: tex });
            const sprite = new THREE.Sprite(sMat);
            sprite.scale.set(4, 1, 1);
            sprite.position.set(n.x, n.y + 1.2, n.z);
            scene.add(sprite);

            nodeMeshes[key] = { box: mesh, outline: line };
        }

        // Draw Edges (Corridors)
        const pathMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 });
        edges.forEach(e => {
            const points = [
                new THREE.Vector3(nodes[e.a].x, nodes[e.a].y + 0.3, nodes[e.a].z),
                new THREE.Vector3(nodes[e.b].x, nodes[e.b].y + 0.3, nodes[e.b].z)
            ];
            const g = new THREE.BufferGeometry().setFromPoints(points);
            scene.add(new THREE.Line(g, pathMaterial));
        });

        function getDist(n1, n2) { return Math.sqrt((n1.x - n2.x) ** 2 + (n1.y - n2.y) ** 2 + (n1.z - n2.z) ** 2); }

        function dijkstra(startId, endId) {
            const dist = {}; const prev = {}; const unvisited = new Set(Object.keys(nodes));
            for (let id of unvisited) dist[id] = Infinity; dist[startId] = 0;

            while (unvisited.size > 0) {
                let curr = null; let currDist = Infinity;
                for (let id of unvisited) {
                    if (dist[id] < currDist) { currDist = dist[id]; curr = id; }
                }
                if (curr === null || currDist === Infinity) break;
                unvisited.delete(curr);
                if (curr === endId) break;

                for (let edge of edges) {
                    let neighbor = null;
                    if (edge.a === curr) neighbor = edge.b;
                    if (edge.b === curr) neighbor = edge.a;
                    if (neighbor !== null && unvisited.has(neighbor)) {
                        let alt = dist[curr] + getDist(nodes[curr], nodes[neighbor]);
                        if (edge.isElevator) alt += 5; // Penalty for elevator waiting time
                        if (alt < dist[neighbor]) { dist[neighbor] = alt; prev[neighbor] = curr; }
                    }
                }
            }
            let path = []; let u = endId;
            while (u !== undefined) { path.unshift(u); u = prev[u]; }
            return path;
        }

        let animationActive = false;
        let animatedLine = null;
        let scannerDot = null;
        let currentPathSeq = [];
        let time = 0;

        function triggerCalculation() {
            const st = startSelect.value; const ed = endSelect.value;
            if (st === ed) return;

            if (animatedLine) scene.remove(animatedLine);
            if (scannerDot) scene.remove(scannerDot);

            currentPathSeq = dijkstra(st, ed);

            const points = currentPathSeq.map(id => new THREE.Vector3(nodes[id].x, nodes[id].y + 0.6, nodes[id].z));
            const gLine = new THREE.BufferGeometry().setFromPoints(points);
            const mLine = new THREE.LineBasicMaterial({ color: 0x00ff88, linewidth: 3 });
            animatedLine = new THREE.Line(gLine, mLine);
            scene.add(animatedLine);

            const sGeom = new THREE.SphereGeometry(0.3, 16, 16);
            const sMat = new THREE.MeshBasicMaterial({ color: 0xccff00 });
            scannerDot = new THREE.Mesh(sGeom, sMat);
            scene.add(scannerDot);

            let totalPathDist = 0;
            for (let i = 0; i < currentPathSeq.length - 1; i++) {
                totalPathDist += getDist(nodes[currentPathSeq[i]], nodes[currentPathSeq[i + 1]]);
            }
            distVal.innerText = Math.floor(totalPathDist * 4) + ' m';
            timeVal.innerText = Math.floor(totalPathDist * 3) + ' s';

            time = 0;
            animationActive = true;
        }

        calcBtn.addEventListener('click', triggerCalculation);

        function getPointOnPath(t, pts) {
            if (t >= 1) return pts[pts.length - 1];
            const segments = pts.length - 1;
            const rawIdx = t * segments;
            const idx = Math.floor(rawIdx);
            const localT = rawIdx - idx;
            const p1 = pts[idx], p2 = pts[idx + 1];
            return new THREE.Vector3().lerpVectors(p1, p2, localT);
        }

        function animate() {
            requestAnimationFrame(animate);
            controls.update();

            const st = startSelect.value; const ed = endSelect.value;
            Object.keys(nodeMeshes).forEach(key => {
                const isElevator = key.includes('1') && !key.includes('G1') || key === 'G4';
                if (key === st || key === ed) {
                    nodeMeshes[key].outline.material.color.setHex(key === st ? 0xccff00 : 0xff2a55);
                    nodeMeshes[key].box.material.opacity = 0.5 + Math.sin(Date.now() / 200) * 0.2;
                } else {
                    nodeMeshes[key].outline.material.color.setHex(isElevator ? 0xccff00 : 0x0044aa);
                    nodeMeshes[key].box.material.opacity = 0.2;
                }
            });

            if (animationActive && scannerDot && currentPathSeq.length > 0) {
                time += 0.005;
                if (time > 1.2) time = 0;
                const clampedTime = Math.min(time, 1);

                const pts = currentPathSeq.map(id => new THREE.Vector3(nodes[id].x, nodes[id].y + 0.6, nodes[id].z));
                const currentPos = getPointOnPath(clampedTime, pts);
                scannerDot.position.copy(currentPos);

                animatedLine.geometry.setDrawRange(0, Math.ceil(clampedTime * pts.length));
            }

            renderer.render(scene, camera);
        }
        animate();

        window.addEventListener('resize', () => {
            if (container.clientWidth > 0) {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
            }
        });

        setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
    }
    initPathFinder();


    /* --- 3. Live Simulator (The Moving Dot Sensor Fusion Map) --- */
    function initLiveDemo() {
        const canvas = document.getElementById('navCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let cw = canvas.width;
        let ch = canvas.height;

        const btnStart = document.getElementById('startDemoBtn');
        const btnDrift = document.getElementById('btnDrift');
        const tLidar = document.getElementById('toggleLidar');
        const tWifi = document.getElementById('toggleWifi');
        const tPdr = document.getElementById('togglePdr');

        const floorPlan = [{ x: 100, y: 100 }, { x: 700, y: 100 }, { x: 700, y: 250 }, { x: 250, y: 250 }, { x: 250, y: 400 }, { x: 100, y: 400 }];
        const pathNodes = [{ x: 175, y: 350 }, { x: 175, y: 175 }, { x: 625, y: 175 }];
        const aps = [{ x: 175, y: 175 }, { x: 625, y: 175 }, { x: 175, y: 350 }];

        let simulationRunning = false;
        let simulateDrift = false;
        let progress = 0;
        const trail = [];
        const driftTrail = [];

        function drawMap() {
            ctx.clearRect(0, 0, cw, ch);
            ctx.strokeStyle = '#1a1f2e'; ctx.lineWidth = 1;
            for (let i = 0; i < cw; i += 40) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, ch); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(cw, i); ctx.stroke();
            }

            if (tWifi.checked) {
                aps.forEach((ap, i) => {
                    const r = 160 + Math.sin(Date.now() / 300 + i) * 10;
                    const grad = ctx.createRadialGradient(ap.x, ap.y, 0, ap.x, ap.y, r);
                    grad.addColorStop(0, 'rgba(0, 68, 170, 0.4)');
                    grad.addColorStop(1, 'rgba(0, 68, 170, 0)');
                    ctx.fillStyle = grad;
                    ctx.beginPath(); ctx.arc(ap.x, ap.y, r, 0, Math.PI * 2); ctx.fill();
                });
            }

            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)'; ctx.strokeStyle = '#0044aa'; ctx.lineWidth = 3;
            ctx.beginPath();
            floorPlan.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
            ctx.closePath(); ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#ccff00'; ctx.beginPath(); ctx.arc(pathNodes[0].x, pathNodes[0].y, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ff2a55'; ctx.beginPath(); ctx.arc(pathNodes[2].x, pathNodes[2].y, 8, 0, Math.PI * 2); ctx.fill();
        }

        function getDotPosition(t) {
            if (t < 0.5) {
                let localT = t / 0.5;
                return { x: pathNodes[0].x + (pathNodes[1].x - pathNodes[0].x) * localT, y: pathNodes[0].y + (pathNodes[1].y - pathNodes[0].y) * localT };
            } else {
                let localT = (t - 0.5) / 0.5;
                return { x: pathNodes[1].x + (pathNodes[2].x - pathNodes[1].x) * localT, y: pathNodes[1].y + (pathNodes[2].y - pathNodes[1].y) * localT };
            }
        }

        function drawLidar(pos) {
            if (!tLidar.checked) return;
            ctx.strokeStyle = 'rgba(204, 255, 0, 0.4)'; ctx.lineWidth = 2;
            let r = (Date.now() % 1000) / 1000 * 150;
            ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2); ctx.stroke();

            ctx.fillStyle = 'rgba(204, 255, 0, 0.15)';
            ctx.beginPath();
            let angle = (Date.now() % 2000) / 2000 * Math.PI * 2;
            ctx.moveTo(pos.x, pos.y); ctx.arc(pos.x, pos.y, 180, angle - 0.6, angle + 0.6); ctx.closePath(); ctx.fill();

            ctx.fillStyle = '#ccff00';
            for (let i = 0; i < 8; i++) {
                let hitA = Math.random() * Math.PI * 2;
                let hitR = Math.random() * 150;
                ctx.beginPath(); ctx.arc(pos.x + Math.cos(hitA) * hitR, pos.y + Math.sin(hitA) * hitR, 1.5, 0, Math.PI * 2); ctx.fill();
            }
        }

        function animate() {
            if (!simulationRunning) { drawMap(); return; }
            drawMap();

            if (progress < 1) {
                progress += 0.0015;
                let currentPos = getDotPosition(progress);

                let pdrX = currentPos.x + (Math.random() - 0.5) * 8;
                let pdrY = currentPos.y + (Math.random() - 0.5) * 8;
                let finalPos = { x: currentPos.x * 0.85 + pdrX * 0.15, y: currentPos.y * 0.85 + pdrY * 0.15 };
                trail.push(finalPos); if (trail.length > 70) trail.shift();

                let dX = currentPos.x + (Math.random() - 0.5) * 8 + (progress * 80);
                let dY = currentPos.y + (Math.random() - 0.5) * 8 - (progress * 40);
                driftTrail.push({ x: dX, y: dY }); if (driftTrail.length > 70) driftTrail.shift();

                if (tPdr.checked) {
                    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath();
                    trail.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
                    ctx.stroke();

                    if (simulateDrift) {
                        ctx.strokeStyle = 'rgba(255, 42, 85, 0.8)'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath();
                        driftTrail.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
                        ctx.stroke(); ctx.setLineDash([]);
                    }
                }

                ctx.fillStyle = '#fff'; ctx.shadowBlur = 15; ctx.shadowColor = '#fff';
                ctx.beginPath(); ctx.arc(finalPos.x, finalPos.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

                if (simulateDrift && tPdr.checked) {
                    ctx.fillStyle = '#ff2a55'; ctx.beginPath(); ctx.arc(dX, dY, 6, 0, Math.PI * 2); ctx.fill();
                }

                drawLidar(simulateDrift ? { x: dX, y: dY } : finalPos);

                document.getElementById('statStatus').innerText = simulateDrift ? 'Drift Occurring' : 'Navigating...';
                document.getElementById('statStatus').style.color = simulateDrift ? '#ff2a55' : '#ccff00';

                let driftError = simulateDrift ? (progress * 18).toFixed(2) : (Math.random() * 0.20 + 0.1).toFixed(2);
                document.getElementById('statDrift').innerText = driftError + 'm ' + (simulateDrift ? '(Error)' : '(Safe)');
                document.getElementById('statDrift').style.color = simulateDrift ? '#ff2a55' : '#ccff00';

                requestAnimationFrame(animate);
            } else {
                document.getElementById('statStatus').innerText = 'Destination Reached';
                btnStart.innerText = 'Restart Simulation';
                simulationRunning = false;
            }
        }

        drawMap();

        btnStart.addEventListener('click', () => {
            simulationRunning = true; progress = 0; trail.length = 0; driftTrail.length = 0;
            simulateDrift = false; btnStart.innerText = 'Reset Calibration';
            animate();
        });

        btnDrift.addEventListener('click', () => {
            if (!simulationRunning) { simulationRunning = true; progress = 0; trail.length = 0; driftTrail.length = 0; }
            simulateDrift = true; btnStart.innerText = 'Reset Calibration';
            animate();
        });

        [tLidar, tWifi, tPdr].forEach(cb => cb.addEventListener('change', () => {
            if (!simulationRunning) drawMap();
        }));

        window.addEventListener('resize', () => {
            if (document.getElementById('live-demo').classList.contains('active-module')) drawMap();
        });
    }
    initLiveDemo();

    /* --- 4. Three.js LiDAR Room (DASHBOARD) --- */
    function initLidar() {
        const container = document.getElementById('lidarContainer');
        const densitySlider = document.getElementById('lidarDensity');
        const densityVal = document.getElementById('lidarDensityVal');

        if (!container || typeof THREE === 'undefined') return;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#030509');

        const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
        camera.position.set(0, 5, 12);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        container.appendChild(renderer.domElement);

        const MAX_POINTS = 10000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(MAX_POINTS * 3);

        let idx = 0;
        for (let i = 0; i < MAX_POINTS; i++) {
            let x, z;
            const segment = Math.random();
            if (segment < 0.4) { x = (Math.random() - 0.5) * 12; z = -6; }
            else if (segment < 0.8) { x = -6; z = (Math.random() - 0.5) * 12; }
            else { x = (Math.random()) * 6; z = 6; }
            let y = (Math.random() - 0.5) * 5;

            if (Math.random() < 0.1) y = -2.5;
            if (Math.random() < 0.1) y = 2.5;

            positions[idx++] = x; positions[idx++] = y; positions[idx++] = z;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({ color: 0xccff00, size: 0.05, transparent: true, opacity: 0.8 });
        const points = new THREE.Points(geometry, material);
        scene.add(points);

        const gridHelper = new THREE.GridHelper(20, 20, 0x001b44, 0x001b44);
        gridHelper.position.y = -2.5;
        scene.add(gridHelper);

        // Scan Pulse Expansion Sphere
        const pulseGeom = new THREE.SphereGeometry(1, 32, 32);
        const pulseMat = new THREE.MeshBasicMaterial({ color: 0x00ff88, wireframe: true, transparent: true, opacity: 0 });
        const pulseSphere = new THREE.Mesh(pulseGeom, pulseMat);
        scene.add(pulseSphere);

        let pulseAnim = 0;
        const btnPing = document.getElementById('pingLidarBtn');
        if (btnPing) {
            btnPing.addEventListener('click', () => {
                pulseSphere.scale.set(1, 1, 1);
                pulseSphere.material.opacity = 0.8;
                pulseAnim = 1;
            });
        }

        let mouseX = 0, mouseY = 0;
        let isDragging = false;
        container.addEventListener('mousedown', () => isDragging = true);
        container.addEventListener('mouseup', () => isDragging = false);
        container.addEventListener('mouseleave', () => isDragging = false);
        container.addEventListener('mousemove', (e) => {
            if (isDragging) {
                points.rotation.y += e.movementX * 0.01;
                points.rotation.x += e.movementY * 0.01;
            }
            const rect = container.getBoundingClientRect();
            mouseX = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
            mouseY = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;
        });

        function animate() {
            requestAnimationFrame(animate);
            if (!isDragging) points.rotation.y += 0.002;

            camera.position.x += (mouseX * 2 - camera.position.x) * 0.05;
            camera.position.y += (mouseY * 2 + 5 - camera.position.y) * 0.05;
            camera.lookAt(0, 0, 0);

            // Handle Pulse Animation
            if (pulseAnim > 0) {
                const s = pulseSphere.scale.x + 0.5;
                pulseSphere.scale.set(s, s, s);
                pulseSphere.material.opacity -= 0.02;
                if (pulseSphere.material.opacity <= 0) pulseAnim = 0;
            }

            let density = parseInt(densitySlider.value);
            let actualDraw = Math.floor((density / 1000) * MAX_POINTS);
            geometry.setDrawRange(0, actualDraw);

            if (density < 300) { densityVal.innerText = "Low"; densityVal.style.color = "#ff2a55"; }
            else if (density < 700) { densityVal.innerText = "Medium"; densityVal.style.color = "#ccff00"; }
            else { densityVal.innerText = "High"; densityVal.style.color = "#00ff88"; }

            renderer.render(scene, camera);
        }
        animate();

        window.addEventListener('resize', () => {
            if (container.clientWidth > 0) {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
            }
        });
    }
    initLidar();

    /* --- 5. Obstacle Course Drag & Drop Mapping (DASHBOARD) --- */
    function initObstacle() {
        const canvas = document.getElementById('obstacleCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const icon = document.getElementById('obstacleIcon');
        const mapContainer = document.getElementById('obstacleMap');

        let obstaclePos = null;

        icon.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', 'obstacle'); });
        mapContainer.addEventListener('dragover', (e) => { e.preventDefault(); });

        mapContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            const rect = mapContainer.getBoundingClientRect();
            obstaclePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
            drawMap();
        });

        function drawMap() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Corridor walls
            ctx.fillStyle = 'rgba(0, 68, 170, 0.4)';
            ctx.fillRect(50, 50, 300, 50);
            ctx.fillRect(180, 10, 40, 130);

            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(70, 75, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillText("A", 65, 60);
            ctx.fillStyle = '#00ff88'; ctx.beginPath(); ctx.arc(330, 75, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillText("B", 325, 60);

            let isBlocked = false;
            if (obstaclePos && obstaclePos.x > 120 && obstaclePos.x < 280 && obstaclePos.y > 30 && obstaclePos.y < 120) {
                isBlocked = true;
            }

            ctx.strokeStyle = '#ccff00'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
            ctx.beginPath(); ctx.moveTo(70, 75);

            if (isBlocked) {
                ctx.lineTo(190, 75); ctx.lineTo(190, 25); ctx.lineTo(290, 25); ctx.lineTo(290, 75); ctx.lineTo(330, 75);
            } else {
                ctx.lineTo(330, 75);
            }
            ctx.stroke(); ctx.setLineDash([]);

            if (obstaclePos) { ctx.font = '24px sans-serif'; ctx.fillText('⛔', obstaclePos.x - 12, obstaclePos.y + 12); }
        }
        drawMap();

        window.addEventListener('resize', () => {
            if (document.getElementById('fusion-dashboard').classList.contains('active-module')) drawMap();
        });
    }
    initObstacle();

    /* --- 6. PDR Stride Graph Waveform (DASHBOARD) --- */
    function initGraph() {
        const canvas = document.getElementById('graphCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const stepCountEl = document.getElementById('stepCount');
        const headingValEl = document.getElementById('headingVal');
        const speedSlider = document.getElementById('pdrSpeed');
        const speedValText = document.getElementById('pdrSpeedVal');

        let points = [];
        let stepCount = 0;
        let heading = 90;
        let frame = 0;

        function animate() {
            requestAnimationFrame(animate);
            if (document.getElementById('fusion-dashboard').classList.contains('hidden-section')) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            ctx.strokeStyle = 'rgba(0, 68, 170, 0.4)';
            ctx.beginPath(); ctx.moveTo(0, canvas.height / 2); ctx.lineTo(canvas.width, canvas.height / 2); ctx.stroke();

            // Interactivity: Speed modifies frequency and amplitude
            let speedMultiplier = speedSlider ? parseFloat(speedSlider.value) : 1;
            if (speedSlider) {
                if (speedMultiplier === 1) { speedValText.innerText = "Walking"; speedValText.style.color = "#ccff00"; }
                else if (speedMultiplier === 2) { speedValText.innerText = "Jogging"; speedValText.style.color = "#ffcc00"; }
                else { speedValText.innerText = "Sprinting"; speedValText.style.color = "#ff2a55"; }
            }

            frame += speedMultiplier;
            let amplitude = Math.sin(frame * 0.1) * (35 * (0.8 + speedMultiplier * 0.2));
            let noise = (Math.random() - 0.5) * (10 * speedMultiplier);
            let val = amplitude + noise;

            points.push(val);
            if (points.length > canvas.width) points.shift();

            // Threshold detection modified by speed
            const threshold = 28 * (0.8 + speedMultiplier * 0.2);
            if (points.length > 5 && points[points.length - 2] > threshold && points[points.length - 3] <= threshold) {
                stepCount++;
                stepCountEl.innerText = stepCount;
                heading = (heading + (Math.random() - 0.5) * 4 + 360) % 360;
                headingValEl.innerText = Math.floor(heading) + '°';
            }

            ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2;
            ctx.beginPath();
            points.forEach((p, i) => {
                if (i === 0) ctx.moveTo(i, canvas.height / 2 - p);
                else ctx.lineTo(i, canvas.height / 2 - p);
            });
            ctx.stroke();
        }
        animate();
    }
    initGraph();

    /* --- 6.5 Hardware Calibration (DASHBOARD) --- */
    function initCalibration() {
        const calGyro = document.getElementById('calGyroBtn');
        const calWifi = document.getElementById('calWifiBtn');
        const healthLight = document.getElementById('healthLight');
        const healthText = document.getElementById('healthStatusText');

        function triggerOverride(msg) {
            healthLight.style.backgroundColor = '#ffcc00';
            healthLight.style.boxShadow = '0 0 15px #ffcc00';
            healthLight.style.animationDuration = '0.2s'; // Fast blink
            healthText.innerText = msg;
            healthText.style.color = '#ffcc00';

            setTimeout(() => {
                healthLight.style.backgroundColor = '#00ff88';
                healthLight.style.boxShadow = '0 0 10px #00ff88';
                healthLight.style.animationDuration = '2s'; // Slow blink
                healthText.innerText = 'Sensors Active';
                healthText.style.color = '#94a3b8';
            }, 2000);
        }

        if (calGyro) calGyro.addEventListener('click', () => triggerOverride('[OVERRIDE] Aligning IMU...'));
        if (calWifi) calWifi.addEventListener('click', () => triggerOverride('[OVERRIDE] Flushing Cache...'));
    }
    initCalibration();

    /* --- 7. Interactive Feature Matching (DASHBOARD - ADVANCED) --- */
    function initVision() {
        const canvas = document.getElementById('visionCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        // Generate random ORB/SIFT-like feature points
        const numPoints = 15;
        let feedPoints = [];
        let dbPoints = [];
        let matchingState = 0; // 0: scanning, 1: connecting, 2: success match

        function generatePoints() {
            feedPoints = []; dbPoints = [];
            for (let i = 0; i < numPoints; i++) {
                // Left split screen points (Live Camera)
                feedPoints.push({
                    x: Math.random() * (canvas.width / 2 - 20) + 10,
                    y: Math.random() * (canvas.height - 20) + 10,
                    size: Math.random() * 3 + 1,
                    angle: Math.random() * Math.PI * 2
                });

                // Right split screen points (Database - slightly offset to simulate different angle)
                let dbHit = Math.random() > 0.3; // 70% chance to have a match
                if (dbHit) {
                    dbPoints.push({
                        idx: i,
                        x: feedPoints[i].x + canvas.width / 2 + (Math.random() - 0.5) * 20,
                        y: feedPoints[i].y + (Math.random() - 0.5) * 20,
                        size: feedPoints[i].size,
                        angle: feedPoints[i].angle + (Math.random() - 0.5) * 0.5
                    });
                } else {
                    // Random noise point
                    dbPoints.push({
                        idx: -1,
                        x: Math.random() * (canvas.width / 2 - 20) + canvas.width / 2 + 10,
                        y: Math.random() * (canvas.height - 20) + 10,
                        size: Math.random() * 3 + 1,
                        angle: Math.random() * Math.PI * 2
                    });
                }
            }
        }

        generatePoints();
        let frame = 0;

        function animate() {
            requestAnimationFrame(animate);
            if (document.getElementById('fusion-dashboard').classList.contains('hidden-section')) return;

            frame++;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw Backgrounds
            ctx.fillStyle = '#010306';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Splitter Line
            ctx.strokeStyle = 'rgba(0, 68, 170, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height); ctx.stroke();

            // Labels
            ctx.fillStyle = '#94a3b8';
            ctx.font = '10px monospace';
            ctx.fillText("CAM_VIEW_01", 10, 15);
            ctx.fillText("REF_DB_42X", canvas.width / 2 + 10, 15);

            // Render camera perspective lines to simulate a hallway on both sides
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 1;

            let timeOffset = (frame % 200) / 200;
            // Left view
            ctx.strokeRect(10 + timeOffset * 30, 20 + timeOffset * 30, (canvas.width / 2) - 20 - timeOffset * 60, canvas.height - 40 - timeOffset * 60);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(canvas.width / 2, canvas.height / 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, canvas.height); ctx.lineTo(canvas.width / 2, canvas.height / 2); ctx.stroke();

            // Right view
            ctx.strokeRect(canvas.width / 2 + 10, 20, (canvas.width / 2) - 20, canvas.height - 40);

            // Periodically switch state
            if (frame % 300 === 0) {
                matchingState = 0; generatePoints();
            } else if (frame % 300 === 100) {
                matchingState = 1;
            } else if (frame % 300 === 200) {
                matchingState = 2;
            }

            const inScan = matchingState === 0;
            const inConnect = matchingState === 1 || matchingState === 2;

            function drawKeypoints(pts, offsetX) {
                pts.forEach(p => {
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.angle);

                    if (inScan) {
                        ctx.strokeStyle = '#ccff00';
                        ctx.beginPath(); ctx.arc(0, 0, p.size + (frame % 20) / 5, 0, Math.PI * 2); ctx.stroke();
                    } else if (inConnect && matchingState === 2 && p.idx !== -1) {
                        ctx.fillStyle = '#00ff88';
                        ctx.shadowBlur = 10; ctx.shadowColor = '#00ff88';
                        ctx.beginPath(); ctx.arc(0, 0, p.size * 1.5, 0, Math.PI * 2); ctx.fill();
                    } else {
                        ctx.fillStyle = '#0044aa';
                        ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2);
                    }
                    ctx.restore();
                });
            }

            drawKeypoints(feedPoints, 0);
            drawKeypoints(dbPoints, canvas.width / 2);

            // Draw connections if linking
            if (inConnect) {
                let matchProgress = matchingState === 1 ? ((frame % 300) - 100) / 100 : 1;

                dbPoints.forEach(dbp => {
                    if (dbp.idx !== -1) {
                        const fp = feedPoints[dbp.idx];
                        ctx.strokeStyle = matchingState === 2 ? 'rgba(0, 255, 136, 0.6)' : 'rgba(204, 255, 0, 0.3)';
                        ctx.lineWidth = matchingState === 2 ? 1.5 : 0.5;

                        let currentX = fp.x + (dbp.x - fp.x) * matchProgress;
                        let currentY = fp.y + (dbp.y - fp.y) * matchProgress;

                        ctx.beginPath();
                        ctx.moveTo(fp.x, fp.y);
                        // Draw line up to the current progress
                        ctx.lineTo(currentX, currentY);
                        ctx.stroke();
                    }
                });

                if (matchingState === 2) {
                    ctx.fillStyle = 'rgba(0, 255, 136, 0.9)';
                    ctx.shadowBlur = 15; ctx.shadowColor = '#00ff88';
                    ctx.fillRect(canvas.width / 2 - 75, canvas.height / 2 - 15, 150, 30);
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#010306';
                    ctx.font = '800 13px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText("MATCH CONFIRMED", canvas.width / 2, canvas.height / 2 + 5);
                }
            }
        }
        animate();
    }
    initVision();

});
