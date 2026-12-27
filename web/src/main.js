import {boot} from './game.js';
boot().catch(e=>{console.error(e);document.getElementById('load').innerHTML='<p>This device can’t draw the sea. The game needs WebGL 2.</p>'});
