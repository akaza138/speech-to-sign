'use client';

import { useGLTF, useAnimations } from '@react-three/drei';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface SignModelProps {
    tokens: string[];
    playSpeed: number;
    onTokenFinished: (index: number) => void;
    /**
     * Optional hex color string to tint the character model.
     * Example: "#ff0000" for red.
     */
    color?: string;
}

export default function SignModel({ tokens, playSpeed, onTokenFinished, color }: SignModelProps) {
    const { scene, animations } = useGLTF('https://s3-us-west-2.amazonaws.com/s.cdpn.io/1376484/stacy_lightweight.glb');
    const { actions, mixer } = useAnimations(animations, scene);

    const [activeIdx, setActiveIdx] = useState(-1);
    const queue = useRef<string[]>([]);
    const currentIdx = useRef(-1);
    const isProcessing = useRef(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && animations.length > 0) {
            (window as any).availableAnimations = animations.map(a => a.name);
            console.log('[SignModel] Stacy Animations:', (window as any).availableAnimations);
        }
        // Apply optional color tint to all mesh materials
        if (color && scene) {
            const threeColor = new THREE.Color(color);
            scene.traverse((obj) => {
                if ((obj as THREE.Mesh).material) {
                    const material = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
                    material.color = threeColor;
                    material.needsUpdate = true;
                }
            });
        }
    }, [animations, color, scene]);

    useEffect(() => {
        if (tokens.length > queue.current.length) {
            const newTokens = tokens.slice(queue.current.length);
            queue.current = [...queue.current, ...newTokens];
            if (!isProcessing.current) processNext();
        }
    }, [tokens]);

    const processNext = () => {
        const nextIdx = currentIdx.current + 1;

        if (nextIdx < queue.current.length) {
            isProcessing.current = true;
            const token = queue.current[nextIdx];
            currentIdx.current = nextIdx;
            setActiveIdx(nextIdx);
            onTokenFinished(nextIdx);

            console.log(`[SignModel] Processing token: ${token}`);

            let animName = 'idle';
            const upper = token.toUpperCase();

            // Skip single alphabet letters — handled by 2D overlay in Dashboard
            if (upper.length === 1 && /[A-Z]/.test(upper)) {
                setTimeout(processNext, 50);
                return;
            }

            if (upper === 'HELLO' || upper === 'HI') {
                animName = animations.find(a => a.name.toLowerCase().includes('wave'))?.name || 'wave';
            } else if (upper === 'ME' || upper === 'YOU' || upper === 'NAME') {
                animName = animations.find(a => a.name.toLowerCase().includes('pockets'))?.name || 'pockets';
            } else if (upper === 'GOOD' || upper === 'THANK_YOU') {
                animName = animations.find(a => a.name.toLowerCase().includes('shrug'))?.name || 'shrug';
            } else if (upper === 'GO' || upper === 'WALK' || upper === 'COLLEGE') {
                animName = animations.find(a => a.name.toLowerCase().includes('walk'))?.name || 'walk';
            } else {
                const found = animations.find(a => a.name.toLowerCase() === token.toLowerCase());
                if (found) {
                    animName = found.name;
                } else {
                    animName = animations.find(a => !a.name.toLowerCase().includes('idle'))?.name || 'idle';
                }
            }

            console.log(`[SignModel] Chosen animation: ${animName}`);

            const action = actions[animName] || actions['idle'] || actions[Object.keys(actions)[0]!];

            if (action) {
                mixer.stopAllAction();
                action.reset()
                    .fadeIn(0.2)
                    .setEffectiveTimeScale(playSpeed)
                    .setLoop(THREE.LoopOnce, 1)
                    .play();

                const duration = (action.getClip().duration / playSpeed) * 1000;
                setTimeout(() => {
                    action.fadeOut(0.2);
                    setTimeout(processNext, 200);
                }, duration);
            } else {
                setTimeout(processNext, 500);
            }
        } else {
            isProcessing.current = false;
            const idle = actions['idle'] || actions['Idle'];
            if (idle) idle.reset().fadeIn(0.5).play();
        }
    };

    return (
        <group position={[0, -2, 0]} scale={2.5}>
            <primitive object={scene} />
        </group>
    );
}

useGLTF.preload('https://s3-us-west-2.amazonaws.com/s.cdpn.io/1376484/stacy_lightweight.glb');
