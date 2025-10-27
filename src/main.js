import './style.css'; // Imports your new CSS
import { ImageParticleEffect } from './ImageParticleEffect.js'; // Import your new class

// 1. Get the container element from your index.html
const container = document.getElementById('particle-container');

// 2. Define the options for your effect
const options = {
  img: '/Images/project-8.jpg', // Vite serves this from the 'public' folder
  particleDensity: 1.5,
  forceStrength: 0.001,
  maxDisplacement: 50,
  returnForce: 0.04,
  className: 'particle-canvas' // A class to add to the canvas
};

// 3. Create a new instance of your class
const particleEffect = new ImageParticleEffect(container, options);