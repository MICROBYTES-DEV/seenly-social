/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React from 'react';

const GlossyGreenFlow = () => {
  return (
    <>
      <style>
        {`
          @keyframes flowGlow1 {
            0% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(5vw, 10vh) scale(1.2); }
            66% { transform: translate(-5vw, 5vh) scale(0.9); }
            100% { transform: translate(0, 0) scale(1); }
          }
          @keyframes flowGlow2 {
            0% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(-5vw, -5vh) scale(1.1); }
            66% { transform: translate(5vw, -10vh) scale(0.85); }
            100% { transform: translate(0, 0) scale(1); }
          }
          .glossy-bg-container {
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100vh;
            background-color: #021a0b;
            pointer-events: none;
            z-index: 0;
            overflow: hidden;
          }
          .glossy-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(100px);
            opacity: 0.6;
            mix-blend-mode: screen;
          }
          .orb-1 {
            width: 80vw; height: 80vw;
            background: radial-gradient(circle, #0C5324 0%, rgba(12, 83, 36, 0) 70%);
            top: -20vh; left: -20vw;
            animation: flowGlow1 15s infinite ease-in-out;
          }
          .orb-2 {
            width: 90vw; height: 90vw;
            background: radial-gradient(circle, #157336 0%, rgba(21, 115, 54, 0) 70%);
            bottom: -30vh; right: -20vw;
            animation: flowGlow2 20s infinite ease-in-out reverse;
          }
          .orb-3 {
            width: 70vw; height: 70vw;
            background: radial-gradient(circle, #23994C 0%, rgba(35, 153, 76, 0) 70%);
            top: 30vh; left: 20vw;
            animation: flowGlow1 18s infinite ease-in-out;
            opacity: 0.4;
          }
        `}
      </style>
      <div className="glossy-bg-container">
        <div className="glossy-orb orb-1"></div>
        <div className="glossy-orb orb-2"></div>
        <div className="glossy-orb orb-3"></div>
      </div>
    </>
  );
};

export default GlossyGreenFlow;
