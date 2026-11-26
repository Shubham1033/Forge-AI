"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";

interface RubiksCubeProps {
  onScrambleTriggerRef?: React.MutableRefObject<(() => void) | null>;
  compact?: boolean;
  statusLabel?: string;
  autoPlay?: boolean;
}

export default function RubiksCube({
  onScrambleTriggerRef,
  compact = false,
  statusLabel,
  autoPlay = true,
}: RubiksCubeProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const cubiesRef = useRef<any[]>([]);
  const abortWaitRef = useRef<(() => void) | null>(null);
  const isLoopRunningRef = useRef(false);

  const [cubeState, setCubeState] = useState({
    status: statusLabel || "Solved",
    detail: "FORGEAI CORE",
    progress: 100,
  });

  const [isSolvedClass, setIsSolvedClass] = useState(true);

  // Pointer drag & inertia refs
  const dragRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
    velX: 0,
    velY: 0,
    currentX: -24,
    currentY: -36,
    baseX: -24,
    baseY: -36,
    idleTime: 0,
  });

  const getCubieSize = useCallback(() => {
    if (typeof window === "undefined") return compact ? 48 : 64;
    const dummy = document.createElement("div");
    dummy.style.width = compact ? "48px" : "var(--s, 64px)";
    dummy.style.position = "absolute";
    dummy.style.visibility = "hidden";
    document.body.appendChild(dummy);
    const size = dummy.offsetWidth || (compact ? 48 : 64);
    document.body.removeChild(dummy);
    return size;
  }, [compact]);

  const getStickers = (x: number, y: number, z: number) => {
    const stickers: Record<string, any> = {};

    // Front Face (z = +1): spells F O R G E A I ✦ ✦
    if (z === 1) {
      const idx = (y + 1) * 3 + (x + 1);
      const frontMap = [
        { char: "F", bg: "var(--red)", color: "var(--yellow)" },
        { char: "O", bg: "var(--white)", color: "var(--red)" },
        { char: "R", bg: "var(--yellow)", color: "var(--red)" },
        { char: "G", bg: "var(--blue)", color: "var(--white)" },
        { char: "E", bg: "var(--red)", color: "var(--white)" },
        { char: "A", bg: "var(--yellow)", color: "var(--blue)" },
        { char: "I", bg: "var(--white)", color: "var(--blue)" },
        { char: "✦", bg: "var(--blue)", color: "var(--yellow)", special: true },
        { char: "✦", bg: "var(--red)", color: "var(--white)", special: true },
      ];
      stickers.front = frontMap[idx];
    }

    // Top Face (y = -1): spells A G E N T S ✦ A I
    if (y === -1) {
      const idx = (z + 1) * 3 + (x + 1);
      const topMap = [
        { char: "A", bg: "var(--white)", color: "var(--red)" },
        { char: "G", bg: "var(--blue)", color: "var(--white)" },
        { char: "E", bg: "var(--yellow)", color: "var(--ink)" },
        { char: "N", bg: "var(--red)", color: "var(--yellow)" },
        { char: "T", bg: "var(--white)", color: "var(--blue)" },
        { char: "S", bg: "var(--red)", color: "var(--white)" },
        { char: "✦", bg: "var(--yellow)", color: "var(--red)", special: true },
        { char: "A", bg: "var(--blue)", color: "var(--yellow)" },
        { char: "I", bg: "var(--white)", color: "var(--ink)" },
      ];
      stickers.top = topMap[idx];
    }

    // Right Face (x = +1): spells B U I L D S ✦ A I
    if (x === 1) {
      const idx = (y + 1) * 3 + (1 - z);
      const rightMap = [
        { char: "B", bg: "var(--yellow)", color: "var(--blue)" },
        { char: "U", bg: "var(--red)", color: "var(--white)" },
        { char: "I", bg: "var(--blue)", color: "var(--yellow)" },
        { char: "L", bg: "var(--white)", color: "var(--red)" },
        { char: "D", bg: "var(--yellow)", color: "var(--ink)" },
        { char: "S", bg: "var(--blue)", color: "var(--white)" },
        { char: "✦", bg: "var(--red)", color: "var(--yellow)", special: true },
        { char: "A", bg: "var(--white)", color: "var(--blue)" },
        { char: "I", bg: "var(--yellow)", color: "var(--red)" },
      ];
      stickers.right = rightMap[idx];
    }

    // Other external faces
    if (z === -1) stickers.back = { bg: "var(--orange)" };
    if (x === -1) stickers.left = { bg: "var(--green)" };
    if (y === 1) stickers.bottom = { bg: "var(--yellow)" };

    return stickers;
  };

  const mul4 = (A: number[], B: number[]) => {
    const C = new Array(16).fill(0);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let k = 0; k < 4; k++) {
          sum += A[r * 4 + k] * B[k * 4 + c];
        }
        C[r * 4 + c] = sum;
      }
    }
    return C;
  };

  const getRotationMatrix = (axis: string, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);

    if (axis === "x") {
      return [
        1, 0, 0, 0,
        0, c, -s, 0,
        0, s, c, 0,
        0, 0, 0, 1,
      ];
    } else if (axis === "y") {
      return [
        c, 0, s, 0,
        0, 1, 0, 0,
        -s, 0, c, 0,
        0, 0, 0, 1,
      ];
    } else {
      return [
        c, -s, 0, 0,
        s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ];
    }
  };

  const roundMatrix = (M: number[]) => M.map((v) => (Math.abs(v) < 1e-4 ? 0 : Math.round(v)));

  const renderCubie = useCallback(
    (cubie: any, customM: number[] | null = null, s: number | null = null) => {
      if (!cubie || !cubie.el) return;
      const M = customM || cubie.matrix;
      const cubieS = s || getCubieSize();
      const css = `matrix3d(
        ${M[0]}, ${M[4]}, ${M[8]},  ${M[12]},
        ${M[1]}, ${M[5]}, ${M[9]},  ${M[13]},
        ${M[2]}, ${M[6]}, ${M[10]}, ${M[14]},
        ${M[3] * cubieS}, ${M[7] * cubieS}, ${M[11] * cubieS}, ${M[15]}
      )`;
      cubie.el.style.transform = css;
    },
    [getCubieSize]
  );

  const renderAll = useCallback(() => {
    const s = getCubieSize();
    cubiesRef.current.forEach((c) => renderCubie(c, null, s));
  }, [getCubieSize, renderCubie]);

  const animateTurn = useCallback(
    (axis: string, layer: number, angle: number, duration = 300): Promise<void> => {
      return new Promise((resolve) => {
        const axisIndex = axis === "x" ? 3 : axis === "y" ? 7 : 11;
        const targetCubies = cubiesRef.current.filter(
          (c) => Math.round(c.matrix[axisIndex]) === layer
        );

        const startTime = performance.now();
        const cubieS = getCubieSize();

        const step = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const ease =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2;

          const currentAngle = angle * ease;
          const R = getRotationMatrix(axis, currentAngle);

          targetCubies.forEach((c) => {
            const animatedM = mul4(R, c.matrix);
            renderCubie(c, animatedM, cubieS);
          });

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            const finalR = getRotationMatrix(axis, angle);
            targetCubies.forEach((c) => {
              c.matrix = roundMatrix(mul4(finalR, c.matrix));
              renderCubie(c, null, cubieS);
            });
            resolve();
          }
        };

        requestAnimationFrame(step);
      });
    },
    [getCubieSize, renderCubie]
  );

  const wait = useCallback((ms: number) => {
    return new Promise((resolve) => {
      abortWaitRef.current = () => resolve(true);
      setTimeout(resolve, ms);
    });
  }, []);

  const triggerManualScramble = useCallback(() => {
    if (abortWaitRef.current) {
      abortWaitRef.current();
    }
  }, []);

  useEffect(() => {
    if (onScrambleTriggerRef) {
      onScrambleTriggerRef.current = triggerManualScramble;
    }
  }, [onScrambleTriggerRef, triggerManualScramble]);

  // Main Scramble & Solve Cycle
  useEffect(() => {
    if (!autoPlay || isLoopRunningRef.current) return;
    isLoopRunningRef.current = true;
    let active = true;

    const runLoop = async () => {
      if (typeof document !== "undefined" && document.fonts) {
        await document.fonts.ready;
      }

      while (active) {
        setIsSolvedClass(true);
        setCubeState({
          status: statusLabel || "Solved",
          detail: "FORGEAI CORE",
          progress: 100,
        });
        await wait(3600);
        if (!active) break;
        setIsSolvedClass(false);

        setCubeState({
          status: "Scrambling",
          detail: "Randomizing axes...",
          progress: 100,
        });
        const moveHistory: { axis: string; layer: number; angle: number }[] = [];
        const axes = ["x", "y", "z"];
        const layers = [-1, 0, 1];
        const angles = [90, -90];
        let lastAxis = "",
          lastLayer = 99;

        const scrambleCount = 10;
        for (let i = 0; i < scrambleCount; i++) {
          if (!active) break;
          let axis: string, layer: number;
          do {
            axis = axes[Math.floor(Math.random() * axes.length)];
            layer = layers[Math.floor(Math.random() * layers.length)];
          } while (axis === lastAxis && layer === lastLayer);

          lastAxis = axis;
          lastLayer = layer;
          const angle = angles[Math.floor(Math.random() * angles.length)];

          moveHistory.push({ axis, layer, angle });
          const progress = Math.round(((scrambleCount - (i + 1)) / scrambleCount) * 100);
          setCubeState({
            status: "Scrambling",
            detail: `Move ${i + 1} of ${scrambleCount}`,
            progress,
          });

          await animateTurn(axis, layer, angle, 280);
        }

        if (!active) break;
        setCubeState({
          status: "Thinking...",
          detail: "Planning synthesis...",
          progress: 0,
        });
        await wait(900);

        if (!active) break;
        setCubeState({
          status: "Solving",
          detail: "Reversing moves...",
          progress: 0,
        });
        const totalSolve = moveHistory.length;
        for (let i = totalSolve - 1; i >= 0; i--) {
          if (!active) break;
          const move = moveHistory[i];
          const solvedSoFar = totalSolve - i;
          const progress = Math.round((solvedSoFar / totalSolve) * 100);
          setCubeState({
            status: "Solving",
            detail: `Move ${solvedSoFar} of ${totalSolve}`,
            progress,
          });

          await animateTurn(move.axis, move.layer, -move.angle, 380);
          await wait(70);
        }
      }
    };

    runLoop();

    return () => {
      active = false;
      isLoopRunningRef.current = false;
    };
  }, [animateTurn, wait, autoPlay, statusLabel]);

  // Orbit & Pointer Drag Interaction with inertia and shortest-path return
  useEffect(() => {
    const stage = stageRef.current;
    const world = worldRef.current;
    if (!stage || !world) return;

    const drag = dragRef.current;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      drag.isDragging = true;
      drag.lastX = "clientX" in e ? e.clientX : e.touches[0].clientX;
      drag.lastY = "clientY" in e ? e.clientY : e.touches[0].clientY;
      drag.velX = 0;
      drag.velY = 0;
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      if (!drag.isDragging) return;
      const px = "clientX" in e ? e.clientX : e.touches[0].clientX;
      const py = "clientY" in e ? e.clientY : e.touches[0].clientY;

      const dx = px - drag.lastX;
      const dy = py - drag.lastY;

      drag.velX = dx;
      drag.velY = dy;

      drag.currentX -= dy * 0.35;
      drag.currentY += dx * 0.35;

      drag.currentX = Math.max(-75, Math.min(75, drag.currentX));

      world.style.transform = `rotateX(${drag.currentX}deg) rotateY(${drag.currentY}deg)`;

      drag.lastX = px;
      drag.lastY = py;
      drag.idleTime = 0;
    };

    const onPointerUp = () => {
      drag.isDragging = false;
    };

    stage.addEventListener("mousedown", onPointerDown);
    window.addEventListener("mousemove", onPointerMove);
    window.addEventListener("mouseup", onPointerUp);

    stage.addEventListener("touchstart", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onPointerMove, { passive: true });
    window.addEventListener("touchend", onPointerUp);

    let animId: number;
    const inertiaLoop = () => {
      if (!drag.isDragging) {
        drag.velX *= 0.92;
        drag.velY *= 0.92;

        if (Math.abs(drag.velX) > 0.02 || Math.abs(drag.velY) > 0.02) {
          drag.currentX -= drag.velY * 0.35;
          drag.currentY += drag.velX * 0.35;
          drag.currentX = Math.max(-75, Math.min(75, drag.currentX));
          world.style.transform = `rotateX(${drag.currentX}deg) rotateY(${drag.currentY}deg)`;
        } else {
          // Gentle sine sway of ±5° on X and ±12° on Y
          drag.idleTime += 0.012;
          const floatX = Math.sin(drag.idleTime * 0.9) * 5;
          const floatY = Math.sin(drag.idleTime * 0.7) * 12;
          world.style.transform = `rotateX(${drag.baseX + floatX}deg) rotateY(${
            drag.baseY + floatY
          }deg)`;
        }
      }
      animId = requestAnimationFrame(inertiaLoop);
    };

    animId = requestAnimationFrame(inertiaLoop);

    return () => {
      cancelAnimationFrame(animId);
      stage.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseup", onPointerUp);

      stage.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("touchmove", onPointerMove);
      window.removeEventListener("touchend", onPointerUp);
    };
  }, []);

  // Build 26 cubies DOM once
  useEffect(() => {
    const world = worldRef.current;
    if (!world || cubiesRef.current.length > 0) return;

    const cubies: any[] = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;

          const el = document.createElement("div");
          el.className = "cubie";

          const stickers = getStickers(x, y, z);
          const faces = ["front", "back", "right", "left", "top", "bottom"];

          faces.forEach((face) => {
            const faceEl = document.createElement("div");
            faceEl.className = `cubie-face f-${face}`;

            const sInfo = stickers[face];
            if (sInfo) {
              const stickerEl = document.createElement("div");
              stickerEl.className = `cube-sticker ${sInfo.special ? "special-sticker" : ""}`;
              stickerEl.style.backgroundColor = sInfo.bg;
              if (sInfo.char) {
                stickerEl.textContent = sInfo.char;
                stickerEl.style.color = sInfo.color || "#FFFFFF";
              }
              faceEl.appendChild(stickerEl);
            }

            el.appendChild(faceEl);
          });

          world.appendChild(el);

          const matrix = [
            1, 0, 0, x,
            0, 1, 0, y,
            0, 0, 1, z,
            0, 0, 0, 1,
          ];

          cubies.push({ x, y, z, matrix, el });
        }
      }
    }

    cubiesRef.current = cubies;
    renderAll();
  }, [renderAll]);

  useEffect(() => {
    const onResize = () => renderAll();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [renderAll]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* 3D Perspective Stage */}
      <div
        ref={stageRef}
        className={`cube-stage cursor-grab active:cursor-grabbing ${compact ? "scale-75" : ""}`}
        role="img"
        aria-label="3D Rubik's Cube representation of ForgeAI agent core"
      >
        <div className="cube-floor-shadow" />
        <div
          ref={worldRef}
          className="cube-world"
          style={{ transform: "rotateX(-24deg) rotateY(-36deg)" }}
        />
      </div>
    </div>
  );
}
