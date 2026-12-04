class Example extends Phaser.Scene
{
    constructor ()
    {
        super();
    }

    preload ()
    {
        this.load.image('cavern1', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Predator-style false-colour infrared thermal heatmap shader sampling cavern1
        //  via iChannel0, layered with dynamic moving monster heat signatures, cryo cold spots,
        //  an IR targeting reticle, and an expanding thermal ping wave.
        const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif

        uniform sampler2D iChannel0;
        uniform float time;
        uniform vec2 resolution;
        uniform vec2 scannerPos;
        uniform vec3 heat0;
        uniform vec3 heat1;
        uniform vec3 heat2;
        uniform vec3 heat3;
        uniform float pingRadius;
        uniform float pingStrength;
        uniform float paletteMode;

        varying vec2 outTexCoord;

        float hash21 (vec2 p)
        {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        //  Classic ironbow / Predator infrared false-colour ramp (cold indigo -> white-hot)
        vec3 predatorPalette (float t)
        {
            t = clamp(t, 0.0, 1.0);
            vec3 c0 = vec3(0.02, 0.01, 0.14);
            vec3 c1 = vec3(0.06, 0.16, 0.62);
            vec3 c2 = vec3(0.46, 0.05, 0.68);
            vec3 c3 = vec3(0.88, 0.10, 0.14);
            vec3 c4 = vec3(1.00, 0.62, 0.06);
            vec3 c5 = vec3(1.00, 0.99, 0.88);

            vec3 col = mix(c0, c1, smoothstep(0.00, 0.22, t));
            col = mix(col, c2, smoothstep(0.22, 0.44, t));
            col = mix(col, c3, smoothstep(0.44, 0.66, t));
            col = mix(col, c4, smoothstep(0.66, 0.84, t));
            col = mix(col, c5, smoothstep(0.84, 1.00, t));
            return col;
        }

        //  White-hot tactical FLIR monochrome palette
        vec3 flirPalette (float t)
        {
            t = clamp(t, 0.0, 1.0);
            vec3 darkBlue = vec3(0.02, 0.04, 0.07);
            vec3 midGrey = vec3(0.42, 0.48, 0.55);
            vec3 whiteHot = vec3(0.98, 0.99, 1.00);
            vec3 col = mix(darkBlue, midGrey, smoothstep(0.05, 0.62, t));
            col = mix(col, whiteHot, smoothstep(0.55, 0.98, t));
            return col;
        }

        //  Night-green thermal visor palette
        vec3 nightGreenPalette (float t)
        {
            t = clamp(t, 0.0, 1.0);
            vec3 deep = vec3(0.01, 0.05, 0.02);
            vec3 mid = vec3(0.08, 0.56, 0.24);
            vec3 hot = vec3(0.84, 1.00, 0.72);
            vec3 col = mix(deep, mid, smoothstep(0.08, 0.62, t));
            col = mix(col, hot, smoothstep(0.58, 0.98, t));
            return col;
        }

        vec3 mapThermal (float t, float mode)
        {
            vec3 p0 = predatorPalette(t);
            vec3 p1 = flirPalette(t);
            vec3 p2 = nightGreenPalette(t);

            vec3 col = mix(p0, p1, smoothstep(0.25, 0.75, mode));
            col = mix(col, p2, smoothstep(1.25, 1.75, mode));
            return col;
        }

        float heatContribution (vec2 uv, float aspect, vec3 sig, float pulse)
        {
            vec2 d = (uv - sig.xy) * vec2(aspect, 1.0);
            float dist = length(d);
            float spread = sig.z > 0.95 ? 24.0 : 34.0;
            float core = exp(-dist * dist * spread);
            float halo = exp(-dist * dist * (spread * 0.28)) * 0.38;
            return (core + halo) * sig.z * pulse;
        }

        void main ()
        {
            vec2 uv = outTexCoord;
            float aspect = resolution.x / resolution.y;

            //  Subtle infrared thermal shimmer & chromatic sensor sample of cavern1
            float wave = sin(uv.y * 55.0 + time * 3.8) * 0.0012;
            vec3 texCol = texture2D(iChannel0, uv + vec2(wave, 0.0)).rgb;

            //  Ambient cavern rock temperature derived from texture luminance + warm floor bias
            float luma = dot(texCol, vec3(0.299, 0.587, 0.114));
            float temp = 0.10 + luma * 0.34 + (1.0 - uv.y) * 0.08;

            //  Subtle organic thermal drift across the damp cavern walls
            float breathing = 0.94 + 0.06 * sin(time * 4.2 + uv.x * 8.0);
            temp += 0.03 * sin(uv.x * 11.0 + time * 0.7) * cos(uv.y * 9.0 - time * 0.5);

            //  Dynamic heat signatures tracking the 4 patrolling monsters (including cold ice golem)
            temp += heatContribution(uv, aspect, heat0, breathing);
            temp += heatContribution(uv, aspect, heat1, 0.96 + 0.04 * sin(time * 5.0 + 1.1));
            temp += heatContribution(uv, aspect, heat2, 0.96 + 0.04 * sin(time * 4.5 + 2.4));
            temp += heatContribution(uv, aspect, heat3, 0.97 + 0.03 * sin(time * 3.2 + 3.7));

            //  Expanding infrared thermal sonar ping wave
            vec2 diffScan = (uv - scannerPos) * vec2(aspect, 1.0);
            float distScan = length(diffScan);
            float pingWave = exp(-pow((distScan - pingRadius) * 26.0, 2.0)) * pingStrength;
            temp += pingWave * 0.36;

            //  Circular thermal amplifier lens around the scanner reticle
            float inLens = smoothstep(0.21, 0.17, distScan);
            temp += inLens * 0.08;

            //  Fine infrared sensor grain
            float grain = (hash21(floor(uv * resolution * 0.5) + fract(time * 17.0)) - 0.5) * 0.035;
            temp = clamp(temp + grain, 0.0, 1.0);

            vec3 col = mapThermal(temp, paletteMode);

            //  Isothermal contour rings inside the targeting lens
            float contours = abs(fract(temp * 10.0) - 0.5);
            float contourLine = smoothstep(0.08, 0.02, contours) * inLens * 0.24;
            col += vec3(0.9, 0.95, 1.0) * contourLine;

            //  Sweeping horizontal IR scanline bar + fine visor scanlines
            float sweepY = fract(-time * 0.18);
            float sweepBand = exp(-abs(uv.y - sweepY) * 42.0) * 0.18;
            float scanlines = 0.93 + 0.07 * sin(uv.y * resolution.y * 1.35);
            col = col * scanlines + vec3(0.35, 0.55, 0.65) * sweepBand;

            //  Predator-style triangular targeting reticle + outer HUD ring around scannerPos
            float outerRing = smoothstep(0.006, 0.001, abs(distScan - 0.185));
            float innerRing = smoothstep(0.004, 0.001, abs(distScan - 0.065));
            float crossH = smoothstep(0.0025, 0.0005, abs(diffScan.y)) * step(0.08, abs(diffScan.x)) * step(abs(diffScan.x), 0.21);
            float crossV = smoothstep(0.0025, 0.0005, abs(diffScan.x)) * step(0.08, abs(diffScan.y)) * step(abs(diffScan.y), 0.21);

            //  Three iconic laser-dot pips arranged in an equilateral triangle
            float triDots = 0.0;

            for (int i = 0; i < 3; i++)
            {
                float a = float(i) * 2.0943951 + 1.5707963;
                vec2 dotPos = vec2(cos(a), sin(a)) * 0.036;
                triDots += smoothstep(0.011, 0.004, length(diffScan - dotPos));
            }

            vec3 hudCol = vec3(0.45, 0.98, 0.85);
            vec3 laserCol = vec3(1.0, 0.18, 0.12);
            col += hudCol * (outerRing * 0.65 + innerRing * 0.45 + (crossH + crossV) * 0.75);
            col += laserCol * triDots * 0.95;

            //  Thermal ping ring glow
            col += vec3(0.4, 0.95, 1.0) * pingWave * 0.55;

            //  Visor vignette around edges
            float vig = smoothstep(1.32, 0.34, length((uv - 0.5) * vec2(1.12, 1.08)));
            col *= (0.72 + 0.28 * vig);

            gl_FragColor = vec4(col, 1.0);
        }
        `;

        //  Initialize thermal state and patrolling cavern monsters
        this.scannerX = 0.5;
        this.scannerY = 0.45;
        this.pingRadius = 0.0;
        this.pingStrength = 0.0;
        this.paletteMode = 0.0;

        this.monsterDefs = [
            {
                frame: 'magmagolem',
                label: 'MAGMA GOLEM',
                tempC: 486,
                heat: 1.05,
                tint: 0xfff5b8,
                scale: 0.56,
                cx: 260,
                cy: 345,
                rx: 155,
                ry: 58,
                speed: 0.68,
                phase: 0.4
            },
            {
                frame: 'troll',
                label: 'CAVERN TROLL',
                tempC: 42,
                heat: 0.72,
                tint: 0xff9b42,
                scale: 0.54,
                cx: 540,
                cy: 390,
                rx: 145,
                ry: 48,
                speed: 0.85,
                phase: 2.1
            },
            {
                frame: 'ogre',
                label: 'CAVE OGRE',
                tempC: 39,
                heat: 0.66,
                tint: 0xff6e3a,
                scale: 0.52,
                cx: 410,
                cy: 245,
                rx: 190,
                ry: 46,
                speed: 0.54,
                phase: 4.0
            },
            {
                frame: 'icegolem',
                label: 'CRYO GOLEM',
                tempC: -34,
                heat: -0.44,
                tint: 0x4ca8ff,
                scale: 0.54,
                cx: 600,
                cy: 270,
                rx: 125,
                ry: 64,
                speed: 0.62,
                phase: 5.2
            }
        ];

        this.heatUniforms = [
            [ 0.32, 0.42, 1.05 ],
            [ 0.68, 0.35, 0.72 ],
            [ 0.51, 0.59, 0.66 ],
            [ 0.75, 0.55, -0.44 ]
        ];

        this.thermalShader = this.add.shader({
            name: 'ThermalHeatVisionScanner',
            fragmentSource: frag,
            initialUniforms: {
                iChannel0: 0,
                resolution: [ 800, 600 ],
                scannerPos: [ 0.5, 0.45 ],
                heat0: [ 0.32, 0.42, 1.05 ],
                heat1: [ 0.68, 0.35, 0.72 ],
                heat2: [ 0.51, 0.59, 0.66 ],
                heat3: [ 0.75, 0.55, -0.44 ],
                pingRadius: 0.0,
                pingStrength: 0.0,
                paletteMode: 0.0
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('scannerPos', [ this.scannerX, this.scannerY ]);
                setUniform('heat0', this.heatUniforms[0]);
                setUniform('heat1', this.heatUniforms[1]);
                setUniform('heat2', this.heatUniforms[2]);
                setUniform('heat3', this.heatUniforms[3]);
                setUniform('pingRadius', this.pingRadius);
                setUniform('pingStrength', this.pingStrength);
                setUniform('paletteMode', this.paletteMode);
            }
        }, 400, 300, 800, 600, [ 'cavern1' ]);

        //  Render thermal-tinted monster silhouettes aligned with their live shader heat signatures
        this.monsters = [];

        for (let i = 0; i < this.monsterDefs.length; i++)
        {
            const def = this.monsterDefs[i];
            const sprite = this.add.image(def.cx, def.cy, 'monsters', def.frame)
                .setScale(def.scale)
                .setTint(def.tint)
                .setAlpha(0.86)
                .setDepth(6);

            const halo = this.add.image(def.cx, def.cy, 'flares', def.heat < 0 ? 'blue' : 'yellow')
                .setScale(def.heat > 0.9 ? 1.05 : 0.72)
                .setAlpha(def.heat < 0 ? 0.25 : 0.32)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(5);

            this.monsters.push({
                def,
                sprite,
                halo,
                baseScale: def.scale
            });
        }

        //  Draw compact thermal colour scale bar along the right margin
        this.buildThermalScaleBar();

        //  Pointer & keyboard controls
        this.targetScreenX = 285;
        this.targetScreenY = 340;
        this.manualUntil = 0;

        this.input.on('pointermove', (pointer) =>
        {
            this.targetScreenX = Phaser.Math.Clamp(pointer.x, 40, 760);
            this.targetScreenY = Phaser.Math.Clamp(pointer.y, 48, 540);
            this.manualUntil = this.time.now + 3500;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.targetScreenX = Phaser.Math.Clamp(pointer.x, 40, 760);
            this.targetScreenY = Phaser.Math.Clamp(pointer.y, 48, 540);
            this.manualUntil = this.time.now + 3500;
            this.triggerThermalPing();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.triggerThermalPing();
        });

        this.modeKey = this.input.keyboard.addKey('M');
        this.modeKey.on('down', () =>
        {
            this.paletteMode = (this.paletteMode + 1.0) % 3.0;
            const names = [ 'IRONBOW IR', 'WHITE-HOT FLIR', 'NIGHT THERMAL' ];
            this.modeText.setText('OPTIC: ' + names[Math.round(this.paletteMode)]);
        });

        //  HUD title, telemetry readout, and bottom control hint
        this.add.text(400, 24, 'Thermal Heat Vision Scanner', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#e8fffb',
            stroke: '#071424',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.telemetryText = this.add.text(20, 24, 'LOCK: MAGMA GOLEM  486°C', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd670',
            backgroundColor: '#050b18cc',
            padding: { x: 8, y: 4 }
        }).setOrigin(0, 0.5).setDepth(20);

        this.modeText = this.add.text(780, 24, 'OPTIC: IRONBOW IR', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#7efce8',
            backgroundColor: '#050b18cc',
            padding: { x: 8, y: 4 }
        }).setOrigin(1, 0.5).setDepth(20);

        this.add.text(400, 572, 'Move / Arrows / WASD: Aim IR Scanner   |   Click / Space: Thermal Ping   |   M: Switch Optic', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#d8f8ff',
            backgroundColor: '#050c1acc',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        //  Fire an opening IR ping shortly after boot so the scene feels active immediately
        this.time.delayedCall(250, () =>
        {
            this.triggerThermalPing();
        });
    }

    buildThermalScaleBar ()
    {
        const barGfx = this.add.graphics().setDepth(15);
        const x = 764;
        const y = 175;
        const w = 14;
        const h = 230;

        barGfx.fillStyle(0x040814, 0.8);
        barGfx.fillRoundedRect(x - 4, y - 22, w + 8, h + 44, 5);

        const stops = [ 0xfffce0, 0xff9e0f, 0xe01a24, 0x750dad, 0x10299e, 0x050324 ];
        const segH = h / stops.length;

        for (let i = 0; i < stops.length; i++)
        {
            barGfx.fillStyle(stops[i], 0.95);
            barGfx.fillRect(x, y + i * segH, w, segH + 1);
        }

        barGfx.lineStyle(1, 0x7efce8, 0.7);
        barGfx.strokeRect(x, y, w, h);

        this.add.text(x + w * 0.5, y - 11, 'HOT', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#fff2b0'
        }).setOrigin(0.5).setDepth(16);

        this.add.text(x + w * 0.5, y + h + 11, 'COLD', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#7ab8ff'
        }).setOrigin(0.5).setDepth(16);
    }

    triggerThermalPing ()
    {
        this.pingRadius = 0.02;
        this.pingStrength = 1.0;
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const t = time * 0.001;

        //  Move patrolling monsters and sync their UV coordinates to the shader heat uniforms
        for (let i = 0; i < this.monsters.length; i++)
        {
            const item = this.monsters[i];
            const d = item.def;

            const prevX = item.sprite.x;
            const mx = d.cx + Math.cos(t * d.speed + d.phase) * d.rx;
            const my = d.cy + Math.sin(t * d.speed * 1.45 + d.phase) * d.ry;

            item.sprite.x = mx;
            item.sprite.y = my;
            item.sprite.setFlipX(mx < prevX);

            const breathe = 1.0 + 0.04 * Math.sin(t * 4.0 + d.phase);
            item.sprite.setScale(item.baseScale * breathe);

            item.halo.x = mx;
            item.halo.y = my;
            item.halo.setScale((d.heat > 0.9 ? 1.08 : 0.74) * breathe);

            //  Convert Phaser screen Y (top=0) to WebGL outTexCoord Y (bottom=0)
            this.heatUniforms[i][0] = mx / 800;
            this.heatUniforms[i][1] = 1.0 - my / 600;
            this.heatUniforms[i][2] = d.heat;
        }

        //  Keyboard or automatic target-tracking reticle movement
        const reticleSpeed = 320;
        let kbX = 0;
        let kbY = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown)
        {
            kbX -= 1;
        }
        else if (this.cursors.right.isDown || this.wasd.D.isDown)
        {
            kbX += 1;
        }

        if (this.cursors.up.isDown || this.wasd.W.isDown)
        {
            kbY -= 1;
        }
        else if (this.cursors.down.isDown || this.wasd.S.isDown)
        {
            kbY += 1;
        }

        if (kbX !== 0 || kbY !== 0)
        {
            this.targetScreenX = Phaser.Math.Clamp(this.targetScreenX + kbX * reticleSpeed * dt, 40, 760);
            this.targetScreenY = Phaser.Math.Clamp(this.targetScreenY + kbY * reticleSpeed * dt, 48, 540);
            this.manualUntil = this.time.now + 3500;
        }
        else if (this.time.now > this.manualUntil)
        {
            //  Auto-track between patrolling heat signatures every few seconds
            const focusIdx = Math.floor(t * 0.28) % this.monsters.length;
            const target = this.monsters[focusIdx].sprite;
            this.targetScreenX = Phaser.Math.Linear(this.targetScreenX, target.x, 1 - Math.exp(-2.8 * dt));
            this.targetScreenY = Phaser.Math.Linear(this.targetScreenY, target.y, 1 - Math.exp(-2.8 * dt));
        }

        this.scannerX = Phaser.Math.Linear(this.scannerX, this.targetScreenX / 800, 1 - Math.exp(-10.0 * dt));
        this.scannerY = Phaser.Math.Linear(this.scannerY, 1.0 - this.targetScreenY / 600, 1 - Math.exp(-10.0 * dt));

        //  Expand and fade thermal sonar ping
        if (this.pingStrength > 0.001)
        {
            this.pingRadius += dt * 0.85;
            this.pingStrength = Math.max(0.0, this.pingStrength - dt * 0.95);
        }

        //  Update live target telemetry readout for the monster nearest the reticle
        const retPx = this.scannerX * 800;
        const retPy = (1.0 - this.scannerY) * 600;
        let closest = this.monsters[0];
        let bestDist = Infinity;

        for (let i = 0; i < this.monsters.length; i++)
        {
            const m = this.monsters[i];
            const dist = Phaser.Math.Distance.Between(retPx, retPy, m.sprite.x, m.sprite.y);

            if (dist < bestDist)
            {
                bestDist = dist;
                closest = m;
            }
        }

        if (bestDist < 155)
        {
            const tempVal = closest.def.tempC + Math.round(Math.sin(t * 5.0) * 2);
            const sign = tempVal > 0 ? '+' : '';
            this.telemetryText.setText('LOCK: ' + closest.def.label + '  ' + sign + tempVal + '°C');
            this.telemetryText.setColor(closest.def.heat < 0 ? '#7cc4ff' : '#ffd670');
        }
        else
        {
            this.telemetryText.setText('SCANNING CAVERN  AMBIENT +14°C');
            this.telemetryText.setColor('#7efce8');
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
