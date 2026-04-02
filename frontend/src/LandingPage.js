// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
import React from 'react';
import BB8LaunchStatus from './BB8Launch';
import BlackHole from './BlackHole';
import BluePlanet from './BluePlanet';

const LandingPage = ({ onStart }) => {
    return (
        <div className="landing-container">
            <div className="landing-glass-card">
                <div className="landing-badge">Assessment Submission</div>
                <h1 className="landing-title">Vector<span>Shift</span></h1>
                <p className="landing-subtitle">
                    Advanced Pipeline Architecture & Node Abstraction
                </p>

                <div className="landing-author">
                    <div className="author-avatar">SN</div>
                    <div className="author-info">
                        <span className="author-role">Architected & Engineered by</span>
                        <span className="author-name">Subhasish Nayak</span>
                    </div>
                </div>

                <div className="landing-features">
                    <div className="feature-item">
                        <span className="feature-icon">⚡</span>
                        <span>Dynamic Parser</span>
                    </div>
                    <div className="feature-item">
                        <span className="feature-icon">✓</span>
                        <span>DAG Validation</span>
                    </div>
                    <div className="feature-item">
                        <span className="feature-icon">🎨</span>
                        <span>Glassmorphism</span>
                    </div>
                </div>

                <BB8LaunchStatus onStart={() => setTimeout(onStart, 500)} />
            </div>

            <div className="floating-space-components left">
                <BlackHole />
            </div>
            <div className="floating-space-components right">
                <BluePlanet />
            </div>
        </div>
    );
};

export default LandingPage;
