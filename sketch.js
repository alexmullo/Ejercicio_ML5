// ============================================
// ALUX ESTUDIO - PROYECTO: BODYCAM HARDCORE
// ============================================

let video;
let faceMesh, handPose;
let faces = [];
let hands = [];
let options = { maxFaces: 1, minConfidence: 0.5, flipped: false };

// Variables de Juego
let estado = 0; 
let cronometro = 0;
let mensaje = "";
let objetivo = { x: 0, y: 0 }; 

// Variables para Dificultad y Efectos
let anguloPantalla = 0;
let ruidoViento = 0; // Para nivel 1
let manoLag = { x: 0, y: 0 }; // Para nivel 2 (retraso)

function preload() {
  faceMesh = ml5.faceMesh(options);
  handPose = ml5.handPose(options);
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();
  
  faceMesh.detectStart(video, results => faces = results);
  handPose.detectStart(video, results => hands = results);
  
  // Usamos la fuente del CSS
  textFont('VT323');
  rectMode(CENTER);
}

function draw() {
  background(10); 

  // --- 1. EFECTOS DE CÁMARA (GLITCH Y ROTACIÓN) ---
  push();
  
  // Efecto de terremoto/glitch aleatorio ocasional
  let shakeX = 0;
  let shakeY = 0;
  if (frameCount % 60 < 5) { // Glitch cada segundo
     shakeX = random(-5, 5);
     shakeY = random(-5, 5);
  }

  // Rotación de pantalla (Niveles de juego)
  if (estado >= 2 && estado <= 4) {
    // Ruido Perlin para movimiento más orgánico y mareante
    anguloPantalla = (noise(frameCount * 0.01) - 0.5) * 0.5; 
    translate(width/2 + shakeX, height/2 + shakeY);
    rotate(anguloPantalla);
    translate(-width/2, -height/2);
  } else {
    translate(shakeX, shakeY);
  }
  
  // DIBUJAR VIDEO (Estirado a pantalla completa)
  // Filtro rojo si fallas mucho (Feedback visual)
  if (estado >= 2 && estado <= 4 && cronometro < 10) tint(255, 200, 200); 
  else noTint();
  
  image(video, 0, 0, width, height);
  
  // Debug visual sutil
  dibujarPuntosDebug();
  
  pop(); 

  // --- 2. CAPA DE INTERFAZ (HUD) ---
  // Marco verde oscuro tipo visión nocturna
  if (estado !== 4) { 
    fill(0, 20, 0, 50);
    noStroke();
    rect(width/2, height/2, width, height);
  }

  // --- 3. LÓGICA DE JUEGO ---
  switch(estado) {
    case 0: pantallaCarga(); break;
    case 1: pantallaIntro(); break;
    case 2: nivelEquilibrioExtremo(); break;
    case 3: nivelNarizLag(); break;
    case 4: nivelLinternaStrobe(); break;
    case 5: pantallaFinal(); break;
  }
  
  // Dibujar elementos de la cámara (REC, Batería, etc.)
  dibujarHUDPolicial();
}


function pantallaCarga() {
  fill(0, 255, 0); textAlign(CENTER); textSize(30);
  text("INICIANDO SISTEMA v4.0...", width/2, height/2);
  
  // Barra de carga falsa
  noFill(); stroke(0, 255, 0); rect(width/2, height/2 + 40, 300, 20);
  fill(0, 255, 0); 
  let w = map(sin(frameCount*0.1), -1, 1, 0, 280);
  noStroke(); rect(width/2, height/2 + 40, w, 10);
  
  if (faces.length > 0) {
    fill(255, 255, 0);
    text(">> SUJETO IDENTIFICADO <<", width/2, height/2 + 100);
    textSize(20); text("[ CLICK PARA INICIAR PROTOCOLO ]", width/2, height/2 + 130);
  } else {
    fill(255, 0, 0); textSize(20);
    text("BUSCANDO ROSTRO...", width/2, height/2 + 100);
  }
}

function pantallaIntro() {
  fill(0, 255, 0); textAlign(CENTER);
  textSize(50); text("TEST DE SOBRIEDAD", width/2, height/3);
  
  textSize(25); fill(200);
  text("PRUEBA 1: Equilibrio (Con viento lateral)", width/2, height/2);
  text("PRUEBA 2: Coordinación (Invertido + LAG)", width/2, height/2 + 40);
  text("PRUEBA 3: Reflejos (Luz Estroboscópica)", width/2, height/2 + 80);
  
  fill(255, 255, 0); text("[ CLICK PARA CONFIRMAR ]", width/2, height*0.85);
}

// NIVEL 1: EQUILIBRIO (CON VIENTO)
function nivelEquilibrioExtremo() {
  mensaje = "MANTÉN LA VERTICAL (CORRIGE EL VIENTO)";
  
  if (faces.length > 0) {
    let p1 = mapearPunto(faces[0].keypoints[33]);  
    let p2 = mapearPunto(faces[0].keypoints[263]); 
    
    let dy = p2.y - p1.y;
    let dx = p2.x - p1.x;
    let anguloCabeza = degrees(atan2(dy, dx));
    
    // TRAMPA: "Viento"
    // Generamos un empuje que cambia lentamente usando Perlin Noise
    // El usuario sentirá que su cabeza "se va" sola y tiene que contrarrestar
    let viento = map(noise(frameCount * 0.01), 0, 1, -15, 15);
    let anguloPercibido = anguloCabeza + viento;
    
    // Visualización del viento (flechas)
    dibujarIndicadorViento(viento);

    strokeWeight(4);
    // Tolerancia media (10 grados) pero difícil por el viento
    if (abs(anguloPercibido) < 10) {
      stroke(0, 255, 0); 
      cronometro += 1; // Carga lento
    } else {
      stroke(255, 0, 0); 
      cronometro = max(0, cronometro - 4); // Castiga muy fuerte
    }
    
    // Línea de ojos
    line(p1.x, p1.y, p2.x, p2.y);
    
    // Línea de referencia (Objetivo)
    stroke(255, 255, 255, 100);
    line(width/2, height/2 - 100, width/2, height/2 + 100);
    
    gestionarProgreso(400, 3);
  }
}

// NIVEL 2: NARIZ (INVERTIDO + LAG)
function nivelNarizLag() {
  mensaje = "TOCA TU NARIZ (HAY RETRASO EN LA SEÑAL)";
  
  if (faces.length > 0) {
    let nariz = mapearPunto(faces[0].keypoints[1]);
    
    // Objetivo parpadeante
    noStroke(); 
    if(frameCount % 10 < 5) fill(255, 0, 0, 150); else fill(255, 0, 0, 50);
    circle(nariz.x, nariz.y, 60);
    
    if (hands.length > 0) {
      let dedoReal = mapearPunto(hands[0].keypoints[8]);
      
      // TRAMPA 1: INVERSIÓN
      let targetX = width - dedoReal.x;
      let targetY = height - dedoReal.y;
      
      // TRAMPA 2: LAG (Lerp)
      // El punto verde no va directo, "persigue" la posición. Se siente pesado.
      manoLag.x = lerp(manoLag.x, targetX, 0.05); // 0.05 es muy lento (mucho lag)
      manoLag.y = lerp(manoLag.y, targetY, 0.05);
      
      // Dibujar línea conectora (el "cable" del lag)
      stroke(0, 255, 0, 100); strokeWeight(1);
      line(targetX, targetY, manoLag.x, manoLag.y);
      
      // Dedo Cursor
      noStroke(); fill(0, 255, 0); 
      circle(manoLag.x, manoLag.y, 20); 
      
      let d = dist(nariz.x, nariz.y, manoLag.x, manoLag.y);
      
      if (d < 50) {
        cronometro += 2;
        fill(255); textSize(20); text("¡CONTACTO ESTABLE!", width/2, height/2 + 120);
      } else {
        cronometro = max(0, cronometro - 0.5);
      }
    } else {
      fill(255); text("MANO REQUERIDA", width/2, height/2 + 100);
    }
    
    gestionarProgreso(300, 4);
  }
}

// NIVEL 3: LINTERNA (STROBE / DISCOTECA)
function nivelLinternaStrobe() {
  mensaje = "PERSIGUE LA LUZ (MODO ESTROBOSCÓPICO)";
  
  // TRAMPA: Parpadeo violento
  // A veces negro total, a veces se ve un poco
  if (frameCount % 10 < 4) {
    background(0); // Negro total
  } else {
    background(0, 200); // Oscuro
  }
  
  // Movimiento errático de la luz
  if (frameCount % 40 == 0) {
    objetivo.x = random(width*0.1, width*0.9);
    objetivo.y = random(height*0.2, height*0.8);
  }
  
  // Luz (más pequeña = más difícil)
  noStroke();
  fill(255, 255, 255, 80); circle(objetivo.x, objetivo.y, 100);
  fill(255); circle(objetivo.x, objetivo.y, 40);
  
  if (faces.length > 0) {
    let nariz = mapearPunto(faces[0].keypoints[1]);
    fill(0, 255, 0); circle(nariz.x, nariz.y, 10); 
    
    let d = dist(nariz.x, nariz.y, objetivo.x, objetivo.y);
    if (d < 60) cronometro += 4; // Hay que ser rápido
    
    gestionarProgreso(350, 5);
  }
}

function pantallaFinal() {
  background(0);
  // Efecto Glitch final
  if (frameCount % 20 < 10) fill(0, 255, 0); else fill(255);
  textSize(60); textAlign(CENTER);
  text("PRUEBA SUPERADA", width/2, height/2);
  
  textSize(25); fill(200);
  text("ESTADO: APTO PARA CONDUCIR", width/2, height/2 + 60);
  
  // Botón de reinicio
  fill(0, 100, 0); rect(width/2, height - 80, 200, 50);
  fill(255); textSize(20); text("REINICIAR SISTEMA", width/2, height - 80);
}

// ============================================
// UI POLICIAL Y UTILIDADES
// ============================================

function dibujarHUDPolicial() {
  // Marco Rojo de Grabación
  fill(255, 0, 0); noStroke();
  if (frameCount % 60 < 30) circle(30, 30, 15); // Parpadeo
  
  fill(255); textAlign(LEFT); textSize(20);
  text("REC", 50, 35);
  
  // Fecha y Hora
  let h = hour(); let m = minute(); let s = second();
  text("14-01-2026 " + nf(h,2) + ":" + nf(m,2) + ":" + nf(s,2), width - 250, 35);
  
  // Crosshair central (Mira)
  stroke(255, 100); strokeWeight(1);
  line(width/2 - 20, height/2, width/2 + 20, height/2);
  line(width/2, height/2 - 20, width/2, height/2 + 20);
  
  // Batería
  noStroke(); fill(0, 255, 0);
  rect(width - 50, height - 30, 40, 15);
  stroke(255); noFill();
  rect(width - 50, height - 30, 44, 19);
  
  // Mensaje Central
  textAlign(CENTER);
  if (estado >= 2 && estado <= 4) {
    fill(0); rect(width/2, 60, 500, 40); // Fondo negro para texto
    fill(255, 255, 0); textSize(25);
    text(">> " + mensaje + " <<", width/2, 60);
  }
}

function dibujarIndicadorViento(v) {
  // Muestra flechas indicando hacia donde empuja el viento
  push();
  translate(width/2, 120);
  fill(0, 255, 255); textSize(20);
  if (v > 5) text("VIENTO: >>>", 0, 0);
  else if (v < -5) text("VIENTO: <<<", 0, 0);
  pop();
}

function mapearPunto(p) {
  let x = map(p.x, 0, video.width, 0, width); 
  let y = map(p.y, 0, video.height, 0, height);
  return {x: x, y: y};
}

function gestionarProgreso(maximo, siguienteNivel) {
  // Barra de progreso con estilo
  stroke(255); noFill();
  rect(width/2, height - 50, 300, 20);
  
  noStroke(); fill(0, 255, 0); 
  let w = map(cronometro, 0, maximo, 0, 290);
  rect(width/2 - 145 + w/2, height - 50, w, 14); 
  
  if (cronometro >= maximo) {
    estado = siguienteNivel;
    cronometro = 0;
  }
}

function dibujarPuntosDebug() {
  if (faces.length > 0) {
    let p = mapearPunto(faces[0].keypoints[1]);
    fill(255, 255, 0); noStroke(); circle(p.x, p.y, 5);
  }
}

function mousePressed() {
  if (estado === 0 && faces.length > 0) estado = 1;
  else if (estado === 1) estado = 2;
  else if (estado === 5) { estado = 1; cronometro = 0; }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}