class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.boss = null;
        this.bossGlow = null;
        this.escorts = [];
        this.orbs = [];
        this.ship = null;
        this.thruster = null;
        this.sparkEmitter = null;
        this.starfield = null;
        this.warningBanner = null;
        this.subWarning = null;
        this.statusText = null;
        this.overdrive = false;
        this.alarmSurge = 0.35;
        this.autoPilot = true;
        this.cursors = null;
        this.keys = null;
    }

    preload ()
    {
        this.load.image('space3', 'assets/skies/space3.png');
        this.load.image('deepSpace', 'assets/skies/deep-space.jpg');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('ship', 'assets/sprites/shmup-ship.png');
        this.load.image('orbRed', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Deep space battlefield backdrop
        this.add.image(400, 300, 'space3').setDepth(0);

        this.starfield = this.add.tileSprite(400, 300, 800, 600, 'deepSpace')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.32)
            .setDepth(1);

        //  Glowing crimson reactor aura behind the giant incoming boss UFO
        this.bossGlow = this.add.ellipse(400, 275, 290, 175, 0xff1e24, 0.32)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(4);

        //  Giant incoming arcade boss UFO
        this.boss = this.add.image(400, 250, 'ufo')
            .setScale(4.6)
            .setTint(0xff9a8a)
            .setDepth(6);

        //  Two smaller escort drones flanking the boss
        this.escorts = [
            this.add.image(205, 295, 'ufo').setScale(1.65).setTint(0xffcc88).setDepth(5),
            this.add.image(595, 295, 'ufo').setScale(1.65).setTint(0xffcc88).setDepth(5)
        ];

        //  Orbiting plasma charge orbs circling the boss hull
        for (let i = 0; i < 6; i++)
        {
            const orb = this.add.image(400, 275, 'orbRed')
                .setScale(1.1)
                .setDepth(7);

            this.orbs.push(orb);
        }

        //  Player fighter thruster & ship (shmup-ship.png faces UP)
        this.thruster = this.add.particles(400, 455, 'flares', {
            frame: [ 'blue', 'white' ],
            speedY: { min: 70, max: 140 },
            speedX: { min: -16, max: 16 },
            scale: { start: 0.22, end: 0.0 },
            alpha: { start: 0.8, end: 0.0 },
            lifespan: 260,
            frequency: 26,
            blendMode: 'ADD'
        }).setDepth(7);

        this.ship = this.add.image(400, 442, 'ship')
            .setScale(2.1)
            .setDepth(8);

        //  Boss plasma alarm bursts
        this.sparkEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 80, max: 280 },
            scale: { start: 0.42, end: 0.0 },
            alpha: { start: 1.0, end: 0.0 },
            lifespan: 460,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Boss Warning Hazard Stripes, Pulsing Red Alarm Vignette & CRT Scanlines Overlay
        //  Premultiplied alpha shader so the incoming giant boss shows through the center!
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform float time;
        uniform vec2 resolution;
        uniform float uAlarmSpeed;
        uniform float uSurge;
        uniform vec2 uBossPos;

        varying vec2 outTexCoord;

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;
            float alarmPulse = 0.5 + 0.5 * sin(time * uAlarmSpeed);
            float fastStrobe = 0.5 + 0.5 * sin(time * (uAlarmSpeed * 2.0));

            vec3 col = vec3(0.0);
            float alpha = 0.0;

            //  Top and bottom scrolling diagonal yellow/black caution hazard bands
            //  Positioned neatly inside the HUD safe frame (leaving room for title & footer)
            float inTopBand = smoothstep(0.895, 0.890, uv.y) * smoothstep(0.805, 0.810, uv.y);
            float inBottomBand = smoothstep(0.185, 0.180, uv.y) * smoothstep(0.095, 0.100, uv.y);
            float bandMask = max(inTopBand, inBottomBand);

            if (bandMask > 0.001)
            {
                float dir = (uv.y > 0.5) ? 1.0 : -1.0;
                float diag = (uv.x * aspect + uv.y * 0.95) * 9.5 + time * 1.9 * dir * (uAlarmSpeed / 6.0);
                float stripe = smoothstep(0.46, 0.54, fract(diag));

                vec3 cautionYellow = vec3(1.0, 0.80, 0.06) * (0.85 + 0.25 * alarmPulse);
                vec3 cautionBlack = vec3(0.06, 0.05, 0.05);
                vec3 stripeCol = mix(cautionBlack, cautionYellow, stripe);

                //  Crisp metallic crimson border edges on the hazard bars
                float topEdge = smoothstep(0.008, 0.0, abs(uv.y - 0.892)) + smoothstep(0.008, 0.0, abs(uv.y - 0.808));
                float botEdge = smoothstep(0.008, 0.0, abs(uv.y - 0.182)) + smoothstep(0.008, 0.0, abs(uv.y - 0.098));
                float border = clamp(topEdge + botEdge, 0.0, 1.0);
                stripeCol = mix(stripeCol, vec3(1.0, 0.18, 0.12), border * 0.85);

                col = stripeCol;
                alpha = bandMask * 0.94;
            }

            //  Pulsing red emergency alarm vignette around screen edges
            vec2 centered = (uv - 0.5) * vec2(1.15, 1.05);
            float edgeDist = length(centered);
            float vignette = smoothstep(0.30, 0.88, edgeDist);
            float alarmStrength = vignette * (0.28 + 0.44 * alarmPulse + uSurge * 0.35);

            vec3 redAlarm = vec3(1.0, 0.06, 0.05);
            col = mix(col, redAlarm * (0.95 + 0.35 * fastStrobe), (1.0 - alpha) * clamp(alarmStrength, 0.0, 0.82));
            alpha = max(alpha, clamp(alarmStrength * 0.82, 0.0, 0.86));

            //  Subtle sweeping red radar scanline & boss targeting lock ring
            vec2 dBoss = (uv - uBossPos) * vec2(aspect, 1.0);
            float rBoss = length(dBoss);
            float lockRing = smoothstep(0.007, 0.0, abs(rBoss - (0.24 + 0.018 * sin(time * 5.0))));
            float crossH = smoothstep(0.004, 0.0, abs(dBoss.y)) * step(0.18, abs(dBoss.x)) * step(abs(dBoss.x), 0.31);
            float crossV = smoothstep(0.004, 0.0, abs(dBoss.x)) * step(0.18, abs(dBoss.y)) * step(abs(dBoss.y), 0.31);
            float reticle = clamp(lockRing + crossH + crossV, 0.0, 1.0) * (1.0 - bandMask);

            vec3 reticleCol = vec3(1.0, 0.26, 0.18);
            col += reticleCol * reticle * (0.55 + 0.45 * alarmPulse);
            alpha = clamp(alpha + reticle * 0.55, 0.0, 0.96);

            //  CRT horizontal scanlines + rolling emergency sweep bar
            float scanline = 0.5 + 0.5 * sin(uv.y * resolution.y * 3.14159);
            float darkLine = (1.0 - scanline) * 0.22;
            float rollBar = exp(-abs(fract(uv.y + time * 0.28) - 0.5) * 28.0) * 0.18;

            col += vec3(1.0, 0.22, 0.10) * (rollBar + uSurge * 0.35);
            alpha = clamp(alpha + darkLine * (1.0 - bandMask) + rollBar * 0.4 + uSurge * 0.22, 0.0, 0.96);

            //  Premultiplied alpha output for clean compositing over the space battle
            gl_FragColor = vec4(col * alpha, alpha);
        }
        `;

        this.add.shader({
            name: 'BossWarningHazardStripesShader',
            fragmentSource: frag,
            initialUniforms: {
                resolution: [ 800, 600 ],
                uAlarmSpeed: 6.2,
                uSurge: 0.35,
                uBossPos: [ 0.5, 0.54 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('uAlarmSpeed', this.overdrive ? 12.0 : 6.2);
                setUniform('uSurge', this.alarmSurge);
                setUniform('uBossPos', [ this.boss.x / 800, 1.0 - this.boss.y / 600 ]);
            }
        }, 400, 300, 800, 600).setDepth(16);

        //  Flashing arcade alert banner positioned cleanly over the upper alert zone
        this.warningBanner = this.add.text(400, 146, 'WARNING: BOSS APPROACHING', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ffeb3b',
            stroke: '#7a0000',
            strokeThickness: 8
        }).setOrigin(0.5).setDepth(22);

        this.subWarning = this.add.text(400, 180, 'CLASS-X DREADNOUGHT DETECTED  //  THREAT LEVEL: EXTREME', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ff8a80',
            stroke: '#240000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(22);

        //  Top HUD title & alert mode readout
        this.add.text(400, 22, 'Boss Warning Hazard Stripes', {
            fontFamily: 'monospace',
            fontSize: '21px',
            color: '#ffe082',
            stroke: '#1c0505',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(24);

        this.statusText = this.add.text(400, 44, 'Alert Mode: STANDARD', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ff9e80',
            stroke: '#1c0505',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(24);

        //  Bottom control hint
        this.add.text(400, 572, 'Click / SPACE: Alarm Surge  |  WASD / Arrows: Pilot Ship  |  O: Toggle Overdrive', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffe8a8',
            stroke: '#1c0505',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(24);

        //  Controls (Scene-scoped, zero Phaser.Input.Keyboard globals)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D');

        this.input.on('pointerdown', () => this.triggerAlarmSurge());
        this.input.keyboard.addKey('SPACE').on('down', () => this.triggerAlarmSurge());
        this.input.keyboard.addKey('O').on('down', () => this.toggleOverdrive());

        //  Trigger an immediate visual burst so the boss alert pops within 500ms
        this.sparkEmitter.explode(14, 400, 275);
    }

    triggerAlarmSurge ()
    {
        this.alarmSurge = 1.0;
        this.sparkEmitter.explode(22, this.boss.x, this.boss.y);
        this.cameras.main.shake(180, 0.006);
    }

    toggleOverdrive ()
    {
        this.overdrive = !this.overdrive;
        this.statusText.setText(this.overdrive ? 'Alert Mode: RED OVERDRIVE' : 'Alert Mode: STANDARD');
        this.triggerAlarmSurge();
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        //  Scroll starfield vertically to convey forward flight into the boss arena
        const scrollRate = this.overdrive ? 125 : 68;
        this.starfield.tilePositionY -= scrollRate * dt;

        //  Decay manual alarm surge flash
        if (this.alarmSurge > 0.0)
        {
            this.alarmSurge = Math.max(0.0, this.alarmSurge - dt * 1.75);
        }

        //  Giant boss UFO looms dramatically with menacing hover sway
        const hoverSpeed = this.overdrive ? 2.1 : 1.15;
        const bossX = 400 + Math.sin(t * hoverSpeed) * 76;
        const bossY = 278 + Math.sin(t * hoverSpeed * 2.0) * 18;
        const pulseScale = 4.6 + Math.sin(t * (this.overdrive ? 9.0 : 4.5)) * 0.22;

        this.boss.setPosition(bossX, bossY);
        this.boss.setScale(pulseScale);
        this.boss.setRotation(Math.cos(t * hoverSpeed) * 0.09);

        this.bossGlow.setPosition(bossX, bossY);
        this.bossGlow.setScale(1.0 + 0.16 * Math.sin(t * 7.5));

        //  Escort drones orbit in formation alongside the giant boss
        this.escorts[0].setPosition(bossX - 185 + Math.cos(t * 2.2) * 18, bossY + 32 + Math.sin(t * 2.6) * 16);
        this.escorts[1].setPosition(bossX + 185 - Math.cos(t * 2.2) * 18, bossY + 32 - Math.sin(t * 2.6) * 16);

        //  Orbiting red plasma charge orbs around the boss
        for (let i = 0; i < this.orbs.length; i++)
        {
            const angle = t * (this.overdrive ? 3.8 : 2.1) + (i / this.orbs.length) * Math.PI * 2;
            const ox = bossX + Math.cos(angle) * 126;
            const oy = bossY + Math.sin(angle) * 58;
            this.orbs[i].setPosition(ox, oy);
            this.orbs[i].setScale(0.95 + 0.28 * Math.sin(t * 8.0 + i));
        }

        //  Flash the arcade warning banner rhythmically
        const flashRate = this.overdrive ? 12.0 : 6.2;
        const flashWave = 0.5 + 0.5 * Math.sin(t * flashRate);
        this.warningBanner.setAlpha(0.32 + 0.68 * flashWave);
        this.warningBanner.setScale(1.0 + 0.035 * flashWave);
        this.warningBanner.setColor(flashWave > 0.5 ? '#ffeb3b' : '#ff3d3d');

        //  Player ship movement (WASD / Arrows or automatic evasive weave)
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
            this.ship.x = Phaser.Math.Clamp(this.ship.x + (moveX / len) * 280 * dt, 75, 725);
            this.ship.y = Phaser.Math.Clamp(this.ship.y + (moveY / len) * 240 * dt, 375, 472);
            this.ship.setRotation(Phaser.Math.Linear(this.ship.rotation, (moveX / len) * 0.22, 0.15));
        }
        else if (this.autoPilot)
        {
            const targetX = 400 + Math.sin(t * 1.45) * 165;
            const targetY = 442 + Math.cos(t * 2.1) * 16;
            const vx = targetX - this.ship.x;
            this.ship.x = Phaser.Math.Linear(this.ship.x, targetX, 0.08);
            this.ship.y = Phaser.Math.Linear(this.ship.y, targetY, 0.08);
            this.ship.setRotation(Phaser.Math.Clamp(vx * 0.012, -0.22, 0.22));
        }
        else
        {
            this.ship.setRotation(Phaser.Math.Linear(this.ship.rotation, 0, 0.14));
        }

        this.thruster.setPosition(this.ship.x, this.ship.y + 20);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#090208',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
