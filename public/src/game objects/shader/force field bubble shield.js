class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.ship = null;
        this.shieldShader = null;
        this.shieldRadius = 112;
        this.shots = [];
        this.impacts = [
            { x: 0.72, y: 0.32, strength: 0.0 },
            { x: -0.65, y: 0.45, strength: 0.0 },
            { x: 0.15, y: -0.78, strength: 0.0 }
        ];
        this.impactCursor = 0;
        this.pulseStrength = 0.0;
        this.autoPilot = true;
        this.fireTimer = 0;
        this.keys = null;
        this.cursors = null;
        this.sparkEmitter = null;
        this.thrusterEmitter = null;
        this.starfield = null;
        this.deflectCount = 0;
        this.statusText = null;
    }

    preload ()
    {
        this.load.image('spaceBg', 'assets/skies/space3.png');
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Layered deep-space background with gentle starfield drift
        this.add.image(400, 300, 'spaceBg').setDepth(0);

        this.starfield = this.add.tileSprite(400, 300, 800, 600, 'deepSpace')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.28)
            .setDepth(1);

        //  Subtle engine thruster trail beneath the ship
        this.thrusterEmitter = this.add.particles(400, 320, 'flares', {
            frame: [ 'blue', 'white' ],
            speedY: { min: 45, max: 110 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.24, end: 0.0 },
            alpha: { start: 0.75, end: 0.0 },
            lifespan: 320,
            frequency: 28,
            blendMode: 'ADD'
        }).setDepth(3);

        //  Player ship (shmup-ship.png faces UP)
        this.ship = this.add.image(400, 310, 'ship')
            .setScale(3.2)
            .setDepth(5);

        //  Impact sparks emitted when orb-red shots ricochet off the shield
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'red', 'white' ],
            speed: { min: 90, max: 260 },
            scale: { start: 0.36, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        //  Hexagonal force field bubble shield shader (WebGL1 / GLSL ES 1.00)
        //  Hexagonal grid distance inspired by Shane / Inigo Quilez 2D hex tiling.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform vec3 uImpact0;
        uniform vec3 uImpact1;
        uniform vec3 uImpact2;
        uniform float uPulse;

        varying vec2 outTexCoord;

        float hexDist (vec2 p)
        {
            p = abs(p);
            float c = dot(p, normalize(vec2(1.0, 1.7320508)));
            return max(c, p.x);
        }

        vec4 hexCoords (vec2 uv)
        {
            vec2 r = vec2(1.0, 1.7320508);
            vec2 h = r * 0.5;
            vec2 a = mod(uv, r) - h;
            vec2 b = mod(uv - h, r) - h;
            vec2 gv = (dot(a, a) < dot(b, b)) ? a : b;
            float edge = 0.5 - hexDist(gv);
            vec2 id = uv - gv;
            return vec4(gv.x, gv.y, edge, fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453));
        }

        vec3 evalImpact (vec2 p, vec3 imp, float hexEdge, float cellHash)
        {
            if (imp.z <= 0.001)
            {
                return vec3(0.0);
            }

            float d = length(p - imp.xy);
            float progress = 1.0 - imp.z;
            float ringRadius = 0.06 + progress * 0.85;
            float ring = exp(-pow((d - ringRadius) * 14.0, 2.0)) * imp.z;
            float hotspot = exp(-d * 5.5) * imp.z;
            float cellLit = smoothstep(0.55, 0.05, d) * imp.z * (0.45 + 0.55 * sin(cellHash * 6.2831 + time * 14.0));
            float wireFlash = smoothstep(0.14, 0.02, hexEdge) * (ring * 1.6 + hotspot * 1.4);

            vec3 ringCol = vec3(0.45, 0.96, 1.0) * ring * 1.45;
            vec3 hotCol = vec3(1.0, 0.94, 0.82) * hotspot * 1.25;
            vec3 cellCol = vec3(0.20, 0.82, 1.0) * cellLit * 0.65;
            vec3 wireCol = vec3(0.85, 0.98, 1.0) * wireFlash;

            return ringCol + hotCol + cellCol + wireCol;
        }

        void main ()
        {
            vec2 p = outTexCoord * 2.0 - 1.0;
            float r = length(p);

            //  Soft outer atmospheric halo just beyond the bubble rim
            if (r > 1.0)
            {
                float halo = exp(-(r - 1.0) * 18.0) * 0.35;
                vec3 haloCol = vec3(0.15, 0.82, 1.0);
                gl_FragColor = vec4(haloCol * halo, halo);
                return;
            }

            //  Spherical projection so hexagons wrap around a 3D energy dome
            float z = sqrt(max(0.0, 1.0 - r * r));
            float fresnel = pow(1.0 - z, 2.8);

            //  Curved surface UV mapped over the hemisphere
            vec2 domeUV = p / (0.42 + z * 0.72);
            vec4 hx = hexCoords(domeUV * 5.2 + vec2(0.0, -time * 0.25));
            float hexEdge = hx.z;
            float cellHash = hx.w;

            //  Crisp hexagonal wireframe + subtle interior shimmer
            float hexLine = smoothstep(0.085, 0.015, hexEdge);
            float scanWave = 0.5 + 0.5 * sin(domeUV.y * 5.0 - time * 3.8 + cellHash * 3.1415);
            float shimmer = smoothstep(0.55, 1.0, scanWave) * (0.28 + 0.72 * fresnel);

            //  Expanding overload pulse wave from center
            float pulseWave = 0.0;
            if (uPulse > 0.001)
            {
                float pr = (1.0 - uPulse) * 1.15;
                pulseWave = exp(-pow((r - pr) * 12.0, 2.0)) * uPulse;
            }

            //  Combine base shield tint, Fresnel rim, and hexagonal energy grid
            vec3 deepCyan = vec3(0.06, 0.52, 0.88);
            vec3 brightCyan = vec3(0.32, 0.95, 1.0);
            vec3 coreWhite = vec3(0.88, 0.99, 1.0);

            vec3 col = deepCyan * (0.18 + 0.45 * fresnel);
            col += brightCyan * hexLine * (0.38 + 0.95 * fresnel + 0.35 * shimmer);
            col += brightCyan * shimmer * 0.22;
            col += coreWhite * pow(fresnel, 2.2) * 0.85;
            col += vec3(0.55, 0.98, 1.0) * pulseWave * (0.9 + hexLine * 1.4);

            //  Evaluate up to 3 simultaneous projectile impact flash rings
            vec3 impGlow = vec3(0.0);
            impGlow += evalImpact(p, uImpact0, hexEdge, cellHash);
            impGlow += evalImpact(p, uImpact1, hexEdge, cellHash);
            impGlow += evalImpact(p, uImpact2, hexEdge, cellHash);
            col += impGlow;

            //  Smooth anti-aliased sphere silhouette mask
            float sphereMask = smoothstep(1.0, 0.96, r);
            float impactAlpha = clamp(length(impGlow) * 0.55, 0.0, 0.65);
            float alpha = (0.09 + fresnel * 0.72 + hexLine * (0.18 + fresnel * 0.32) + pulseWave * 0.45 + impactAlpha) * sphereMask;
            alpha = clamp(alpha, 0.0, 0.95);

            //  Premultiplied alpha output for clean compositing over the ship
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.shieldShader = this.add.shader({
            name: 'ForceFieldBubbleShield',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 260, 260 ],
                uImpact0: [ 0.72, 0.32, 0.0 ],
                uImpact1: [ -0.65, 0.45, 0.0 ],
                uImpact2: [ 0.15, -0.78, 0.0 ],
                uPulse: 0.0
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ 260, 260 ]);
                setUniform('uImpact0', [ this.impacts[0].x, this.impacts[0].y, this.impacts[0].strength ]);
                setUniform('uImpact1', [ this.impacts[1].x, this.impacts[1].y, this.impacts[1].strength ]);
                setUniform('uImpact2', [ this.impacts[2].x, this.impacts[2].y, this.impacts[2].strength ]);
                setUniform('uPulse', this.pulseStrength);
            }
        }, this.ship.x, this.ship.y, 260, 260).setDepth(10);

        //  Keyboard controls (Scene-scoped, zero Phaser.Input.Keyboard globals)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D');

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.triggerShieldPulse());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () =>
        {
            this.autoPilot = true;
            this.triggerShieldPulse();
        });

        //  Click anywhere to launch an orb-red shot directly toward the shield
        this.input.on('pointerdown', (pointer) =>
        {
            const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.ship.x, this.ship.y);

            if (dist < this.shieldRadius + 16)
            {
                this.triggerImpactAt(pointer.x, pointer.y);
            }
            else
            {
                this.spawnShotFrom(pointer.x, pointer.y, 370);
            }
        });

        //  Pre-warm incoming shots and an immediate impact flash so the demo pops within 800ms
        this.spawnShotFrom(110, 145, 300);
        this.spawnShotFrom(695, 195, 315);
        this.spawnShotFrom(640, 485, 290);
        this.spawnShotFrom(155, 455, 280);
        this.triggerImpactAt(this.ship.x + 88, this.ship.y - 52);

        //  HUD title & control hint
        this.add.text(400, 24, 'Force Field Bubble Shield', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#a8f6ff',
            stroke: '#041224',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 50, 'Deflections: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#78d8ee',
            stroke: '#041224',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click: Fire Shot at Shield  |  WASD / Arrows: Move Ship  |  SPACE: Pulse  |  R: Auto-Pilot', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#bfefff',
            stroke: '#041224',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);
    }

    triggerShieldPulse ()
    {
        this.pulseStrength = 1.0;

        //  Push back any nearby incoming shots
        for (let i = 0; i < this.shots.length; i++)
        {
            const shot = this.shots[i];
            const dx = shot.sprite.x - this.ship.x;
            const dy = shot.sprite.y - this.ship.y;
            const dist = Math.hypot(dx, dy);

            if (!shot.deflected && dist < this.shieldRadius + 70)
            {
                const nx = dx / (dist || 1);
                const ny = dy / (dist || 1);
                shot.vx = nx * 360;
                shot.vy = ny * 360;
                shot.deflected = true;
                this.sparkEmitter.explode(10, shot.sprite.x, shot.sprite.y);
            }
        }
    }

    triggerImpactAt (worldX, worldY)
    {
        //  Convert world offset to shader UV space (-1..1, WebGL Y-up)
        const nx = Phaser.Math.Clamp((worldX - this.ship.x) / this.shieldRadius, -0.95, 0.95);
        const ny = Phaser.Math.Clamp(-(worldY - this.ship.y) / this.shieldRadius, -0.95, 0.95);

        const slot = this.impacts[this.impactCursor];
        slot.x = nx;
        slot.y = ny;
        slot.strength = 1.0;

        this.impactCursor = (this.impactCursor + 1) % this.impacts.length;
        this.sparkEmitter.explode(14, worldX, worldY);
    }

    spawnShotFrom (x, y, speed)
    {
        //  Aim toward the ship with a tiny spread so impacts strike across the dome
        const angle = Phaser.Math.Angle.Between(x, y, this.ship.x, this.ship.y) + Phaser.Math.FloatBetween(-0.14, 0.14);
        const sprite = this.add.image(x, y, 'orbRed')
            .setScale(1.15)
            .setDepth(8);

        this.shots.push({
            sprite,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            deflected: false,
            life: 3200
        });
    }

    spawnPerimeterShot ()
    {
        const side = Phaser.Math.Between(0, 3);
        let x = 0;
        let y = 0;

        if (side === 0)
        {
            x = Phaser.Math.Between(40, 760);
            y = -20;
        }
        else if (side === 1)
        {
            x = 820;
            y = Phaser.Math.Between(60, 540);
        }
        else if (side === 2)
        {
            x = Phaser.Math.Between(40, 760);
            y = 620;
        }
        else
        {
            x = -20;
            y = Phaser.Math.Between(60, 540);
        }

        this.spawnShotFrom(x, y, Phaser.Math.Between(250, 340));
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Scroll starfield backdrop slowly
        this.starfield.tilePositionY -= 32 * dt;

        //  Check manual keyboard movement
        let moveX = 0;
        let moveY = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown)
        {
            moveX -= 1;
        }
        if (this.cursors.right.isDown || this.keys.D.isDown)
        {
            moveX += 1;
        }
        if (this.cursors.up.isDown || this.keys.W.isDown)
        {
            moveY -= 1;
        }
        if (this.cursors.down.isDown || this.keys.S.isDown)
        {
            moveY += 1;
        }

        if (moveX !== 0 || moveY !== 0)
        {
            this.autoPilot = false;
            const len = Math.hypot(moveX, moveY);
            this.ship.x = Phaser.Math.Clamp(this.ship.x + (moveX / len) * 260 * dt, 130, 670);
            this.ship.y = Phaser.Math.Clamp(this.ship.y + (moveY / len) * 260 * dt, 130, 470);
            this.ship.setRotation(Phaser.Math.Linear(this.ship.rotation, (moveX / len) * 0.16, 0.14));
        }
        else if (this.autoPilot)
        {
            const targetX = 400 + Math.sin(t * 0.85) * 95;
            const targetY = 305 + Math.sin(t * 1.7) * 42;
            const vx = targetX - this.ship.x;
            this.ship.x = Phaser.Math.Linear(this.ship.x, targetX, 0.08);
            this.ship.y = Phaser.Math.Linear(this.ship.y, targetY, 0.08);
            this.ship.setRotation(Phaser.Math.Clamp(vx * 0.015, -0.2, 0.2));
        }
        else
        {
            this.ship.setRotation(Phaser.Math.Linear(this.ship.rotation, 0, 0.12));
        }

        //  Keep shield shader and engine thruster locked to the ship
        this.shieldShader.setPosition(this.ship.x, this.ship.y);
        this.thrusterEmitter.setPosition(this.ship.x, this.ship.y + 30);

        //  Decay impact flash rings and overload pulse smoothly
        for (let i = 0; i < this.impacts.length; i++)
        {
            if (this.impacts[i].strength > 0.0)
            {
                this.impacts[i].strength = Math.max(0.0, this.impacts[i].strength - dt * 1.45);
            }
        }

        if (this.pulseStrength > 0.0)
        {
            this.pulseStrength = Math.max(0.0, this.pulseStrength - dt * 1.6);
        }

        //  Auto-fire incoming orb-red shots from screen perimeter
        this.fireTimer += delta;

        if (this.fireTimer >= 520)
        {
            this.fireTimer = 0;
            this.spawnPerimeterShot();
        }

        //  Update shots and handle shield deflection physics
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const shot = this.shots[i];
            const sp = shot.sprite;

            sp.x += shot.vx * dt;
            sp.y += shot.vy * dt;
            sp.rotation += 6.0 * dt;
            shot.life -= delta;

            const dx = sp.x - this.ship.x;
            const dy = sp.y - this.ship.y;
            const dist = Math.hypot(dx, dy);

            if (!shot.deflected && dist <= this.shieldRadius)
            {
                //  Reflect velocity across the sphere surface normal
                const nx = dx / (dist || 1);
                const ny = dy / (dist || 1);
                const dot = shot.vx * nx + shot.vy * ny;

                shot.vx = (shot.vx - 2.0 * dot * nx) * 1.15;
                shot.vy = (shot.vy - 2.0 * dot * ny) * 1.15;
                shot.deflected = true;
                shot.life = Math.min(shot.life, 1200);

                //  Snap to shield edge and trigger glowing impact flash ring
                sp.x = this.ship.x + nx * (this.shieldRadius + 4);
                sp.y = this.ship.y + ny * (this.shieldRadius + 4);
                sp.setTint(0xffaa44);

                this.triggerImpactAt(sp.x, sp.y);
                this.deflectCount++;
                this.statusText.setText('Deflections: ' + this.deflectCount);
            }

            if (shot.deflected)
            {
                sp.alpha = Math.max(0.0, shot.life / 1200);
            }

            if (shot.life <= 0 || sp.x < -60 || sp.x > 860 || sp.y < -60 || sp.y > 660)
            {
                sp.destroy();
                this.shots.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
