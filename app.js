
// GLOBALS & STATE MANAGEMENT
let currentQuestionIndex = 0;
let quizScore = 0;
let activeCameraStream = null;

// Game Loop Variable Handles
let gameAnimationId = null;
let isGameOver = false;
let gameScore = 0;
let gameSpeed = 4.5;
const gravity = 0.6;

// HTML5 Canvas Context Handles
let canvas = null;
let ctx = null;
let player = null;
let obstacles = [];


// SCREEN SWITCHER ROUTER ENGINE
function navigateTo(viewId) {
    // Smoothly scroll visitor back to top when transitions trigger
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Clean up active running assets to conserve processor memory
    stopPhotoboothStream();
    stopGameLoop();

    // Hide all view panels
    document.getElementById('main-view').classList.add('hidden');
    document.getElementById('quiz-view').classList.add('hidden');
    document.getElementById('photobooth-view').classList.add('hidden');
    document.getElementById('game-view').classList.add('hidden');
    
    // Unveil targeted view panel
    document.getElementById(viewId).classList.remove('hidden');

    // Route lifecycle hook initializers
    if (viewId === 'quiz-view') {
        startQuiz();
    } else if (viewId === 'photobooth-view') {
        initiatePhotobooth();
    } else if (viewId === 'game-view') {
        initiateGame();
    }
}


// QUIZ ENGINE MODULE
const quizQuestions = [
    {
        text: "Pick your ideal relaxing weekend routine:",
        options: [
            { text: "Curling up with hot tea listening to rain sounds", points: 2 },
            { text: "Strolling through a sun-lit garden exploring bamboo trails", points: 5 }
        ]
    },
    {
        text: "How do you style your digital study setups?",
        options: [
            { text: "Minimalist, faint cream textures, warm low-light settings", points: 2 },
            { text: "Full custom pastel widgets with stickers everywhere", points: 5 }
        ]
    }
];

function startQuiz() {
    currentQuestionIndex = 0;
    quizScore = 0;
    renderQuizQuestion();
}

function renderQuizQuestion() {
    const questionTextElement = document.getElementById('question-text');
    const optionsContainerElement = document.getElementById('options-container');
    
    if (!questionTextElement || !optionsContainerElement) return;

    const currentQuestion = quizQuestions[currentQuestionIndex];
    questionTextElement.innerText = currentQuestion.text;
    optionsContainerElement.innerHTML = '';
    
    currentQuestion.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = "w-full text-left p-4 rounded-2xl border-2 border-stone-100 bg-white/60 text-stone-600 hover:text-stone-900 hover:border-pink-300 hover:bg-pink-50/40 transition-all duration-200 text-sm font-medium cursor-pointer transform active:scale-98 shadow-sm";
        btn.innerText = opt.text;
        btn.onclick = () => handleQuizAnswer(opt.points);
        optionsContainerElement.appendChild(btn);
    });
}

function handleQuizAnswer(points) {
    quizScore += points;
    currentQuestionIndex++;
    
    if (currentQuestionIndex < quizQuestions.length) {
        renderQuizQuestion();
    } else {
        navigateTo('photobooth-view');
    }
}


// WEBCAM & PHOTOBOOTH SYSTEM

async function initiatePhotobooth() {
    const resultLabel = document.getElementById('result-type');
    if (resultLabel) {
        resultLabel.innerText = quizScore <= 4 ? "Mochi Giant Panda Den " : "Sprout Red Panda Treehouse ";
    }

    const videoElement = document.getElementById('webcam');
    if (!videoElement) return;

    try {
        // Request secure media access to physical system camera
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480, facingMode: "user" } 
        });
        activeCameraStream = stream;
        videoElement.srcObject = stream;
    } catch (err) {
        console.warn("Webcam access declined or blocked: ", err);
    }
}

function stopPhotoboothStream() {
    if (activeCameraStream) {
        // Turn off camera hardware track safely to shut off system camera light
        activeCameraStream.getTracks().forEach(track => track.stop());
        activeCameraStream = null;
    }
}

function takePhoto() {
    const video = document.getElementById('webcam');
    if (!video || !video.srcObject) {
        alert("Camera stream must be active to snap a picture!");
        return;
    }
    
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = video.videoWidth || 640;
    captureCanvas.height = video.videoHeight || 480;
    const captureCtx = captureCanvas.getContext('2d');
    
    // Invert rendering vectors to match mirror tracking look
    captureCtx.translate(captureCanvas.width, 0);
    captureCtx.scale(-1, 1);
    captureCtx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
    
    // Stamp the cute panda onto the lower corner of the image before exporting
    captureCtx.font = "100px serif";
    // x=40 positions it perfectly on the side to match your viewport layout
    captureCtx.fillText("🐼", 40, captureCanvas.height - 20);
    
    // Convert to downloadable static image pointer payload
    const imageUrl = captureCanvas.toDataURL('image/png');
    const downloadLink = document.createElement('a');
    downloadLink.href = imageUrl;
    downloadLink.download = 'cozy-den-snapshot.png';
    downloadLink.click();
}

// 2D ARCADE PHYSICS ENGINE (PANDA RUNNER)
function initiateGame() {
    canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    // Reset game tracking states
    isGameOver = false;
    gameScore = 0;
    gameSpeed = 4.5;
    obstacles = [];

    // Initialize the main player tracking object dimensions
    player = {
        x: 60,
        y: canvas.height - 46, // Center coordinate height offset calculation
        radius: 16,
        vy: 0,
        jumpForce: -10.5,
        grounded: true,
        groundLevel: canvas.height - 30, // Leave space for cozy ground strip line

        jump: function() {
            if (this.grounded) {
                this.vy = this.jumpForce;
                this.grounded = false;
            }
        },
        update: function() {
            // Apply constant gravity vector forces downwards
            this.vy += gravity;
            this.y += this.vy;

            // Enforce floor plane bounds collision
            if (this.y >= this.groundLevel - this.radius) {
                this.y = this.groundLevel - this.radius;
                this.vy = 0;
                this.grounded = true;
            }
        },
        draw: function() {
            // 1. Draw Fluffy White Main Face
            ctx.fillStyle = "#ffffff";
            ctx.strokeStyle = "#e9d5db";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // 2. Draw Left & Right Ears
            ctx.fillStyle = "#3c3738";
            ctx.beginPath();
            ctx.arc(this.x - 11, this.y - 12, 6, 0, Math.PI * 2); // Left
            ctx.arc(this.x + 11, this.y - 12, 6, 0, Math.PI * 2); // Right
            ctx.fill();

            // 3. Draw Inner Ear Highlights
            ctx.fillStyle = "#fbcfe8";
            ctx.beginPath();
            ctx.arc(this.x - 11, this.y - 12, 3, 0, Math.PI * 2);
            ctx.arc(this.x + 11, this.y - 12, 3, 0, Math.PI * 2);
            ctx.fill();

            // 4. Draw Rosy Pastel Blush Cheeks
            ctx.fillStyle = "#fba3b4";
            ctx.beginPath();
            ctx.arc(this.x - 7, this.y + 4, 3, 0, Math.PI * 2);
            ctx.arc(this.x + 7, this.y + 4, 3, 0, Math.PI * 2);
            ctx.fill();

            // 5. Draw Contented Sleeping Eyes (Arc Strokes)
            ctx.strokeStyle = "#3c3738";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x - 6, this.y - 1, 2, Math.PI, 0, false); // Left eye curve
            ctx.arc(this.x + 6, this.y - 1, 2, Math.PI, 0, false); // Right eye curve
            ctx.stroke();
        }
    };

    // Attach keyboard listener logic controls safely
    window.removeEventListener('keydown', handleGameInput);
    window.addEventListener('keydown', handleGameInput);
    canvas.removeEventListener('click', handleCanvasClick);
    canvas.addEventListener('click', handleCanvasClick);

    // Enter execution rendering frame loop
    gameLoop();
}

function handleGameInput(e) {
    if (e.code === 'Space') {
        e.preventDefault(); // Stop webpage from jumping down when typing spacebar
        if (isGameOver) {
            initiateGame();
        } else {
            player.jump();
        }
    }
}

function handleCanvasClick() {
    if (isGameOver) {
        initiateGame();
    } else {
        player.jump();
    }
}

function stopGameLoop() {
    if (gameAnimationId) {
        cancelAnimationFrame(gameAnimationId);
        gameAnimationId = null;
    }
}

// Obstacle Data Generator Class
class BambooObstacle {
    constructor() {
        this.width = 16;
        this.height = Math.floor(Math.random() * 25) + 22; // Random varying heights
        this.x = canvas.width + 20;
        this.y = canvas.height - 30 - this.height;
    }

    update() {
        this.x -= gameSpeed;
    }

    draw() {
        // Draw Cute Segmented Bamboo stalks instead of boring blocks
        ctx.fillStyle = "#a7f3d0"; // Soft pastel green body
        ctx.strokeStyle = "#059669"; // Darker green branch bounds
        ctx.lineWidth = 2;

        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.strokeRect(this.x, this.y, this.width, this.height);

        // Draw segmented line details
        ctx.beginPath();
        ctx.moveTo(this.x, this.y + this.height * 0.5);
        ctx.lineTo(this.x + this.width, this.y + this.height * 0.5);
        ctx.stroke();

        // Draw a tiny pastel green leaf sprout popping out
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.ellipse(this.x + this.width + 4, this.y + 8, 5, 3, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

function gameLoop() {
    if (isGameOver) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Render base scenery floor plane strip line
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 30);
    ctx.lineTo(canvas.width, canvas.height - 30);
    ctx.stroke();

    // 2. Engine updates and layout calculations
    player.update();
    player.draw();

    // Spawn new incoming tracking elements based on a random pacing filter calculation
    if (obstacles.length === 0 || (canvas.width - obstacles[obstacles.length - 1].x > 180 && Math.random() < 0.015)) {
        obstacles.push(new BambooObstacle());
    }

    // Process tracking vectors backwards to handle splicing safely
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].update();
        obstacles[i].draw();

        // Check for Circle-to-Box math bounding coordinate impacts
        if (checkCollision(player, obstacles[i])) {
            triggerGameOver();
            return;
        }

        // Wipe out obstacle elements that scroll completely past view window bounds safely
        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            gameScore++;
            // Dynamically scale up runtime game velocity over time to build game progression challenge
            if (gameScore % 5 === 0) gameSpeed += 0.4;
        }
    }

    // 3. Score dashboard printing layer overlay
    ctx.fillStyle = "#57534e";
    ctx.font = "bold 14px Fredoka, sans-serif";
    ctx.fillText(`Score: ${gameScore}`, 24, 28);

    gameAnimationId = requestAnimationFrame(gameLoop);
}

function checkCollision(p, o) {
    // Find closest pixel coordinates matching player center position vectors
    let closestX = Math.max(o.x, Math.min(p.x, o.x + o.width));
    let closestY = Math.max(o.y, Math.min(p.y, o.y + o.height));

    // Calculate hypotenuse vector distance parameters 
    let distanceX = p.x - closestX;
    let distanceY = p.y - closestY;
    let distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

    return distanceSquared < (p.radius * p.radius);
}

function triggerGameOver() {
    isGameOver = true;
    
    // Draw semi-opaque cozy darkening layer
    ctx.fillStyle = "rgba(15, 12, 12, 0.45)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Print text alerts
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 24px Fredoka, sans-serif";
    ctx.fillText("Nap Time! (Game Over)", canvas.width / 2, canvas.height / 2 - 10);
    
    ctx.font = "14px Fredoka, sans-serif";
    ctx.fillStyle = "#bae6fd";
    ctx.fillText(`Final Score: ${gameScore} Press Spacebar or Click to Try Again`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.textAlign = "start"; // Restore baseline configuration parameters
}