//  Classic Amiga / Atari ST 3D Morphing Vector Balls — 64 perspective-projected, Z-sorted
//  sprites casting dynamic floor shadows while morphing smoothly across 6 iconic 3D formations.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ball-tlb', 'assets/demoscene/ball-tlb.png');
        this.load.image('blue-ball', 'assets/demoscene/blue_ball.png');
        this.load.image('green-ball', 'assets/demoscene/green_ball.png');
        this.load.image('doc-ball', 'assets/demoscene/doc-ball.png');
        this.load.image('vec-ball', 'assets/demoscene/vectorball1.png');
        this.load.image('checker', 'assets/demoscene/checker-floor.png');
        this.load.image('steel', 'assets/fonts/retro/steel.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('steel', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'steel',
            width: 32,
            height: 32,
            chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!?" ',
            charsPerRow: 10
        }));

        //  Phaser 4.3 retro copper horizon sky + drifting stars
        this.sky = this.add.sky({
            colors: [ 0x040717, 0x0c1438, 0x22124d, 0x451559, 0x0c0b24 ],
            bandHeight: 8
        }, 0, 0, 800, 404);

        this.sky.addStars({
            count: 110,
            speedX: -22,
            size: 2,
            color: 0xdbeafe
        });

        //  Seamless blue perspective checker floor
        this.floor = this.add.image(400, 502, 'checker').setDisplaySize(880, 196).setDepth(1);

        //  Copper horizon glow strip
        this.add.sky({
            colors: [ 0x000000, 0x2563eb, 0x38bdf8, 0xffffff, 0x38bdf8, 0x2563eb, 0x000000 ],
            bandHeight: 2,
            gradientHeight: 20,
            repeat: true,
            scrollSpeed: 30
        }, 0, 398, 800, 10).setDepth(2);

        //  Header title + current shape readout
        this.add.bitmapText(400, 34, 'steel', '3D VECTOR BALLS').setOrigin(0.5).setScale(1.1).setDepth(900);

        this.shapeText = this.add.text(400, 74, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(900);

        //  Build 6 classic 64-point 3D demoscene formations
        this.count = 64;
        this.formations = [
            { name: 'CUBE (4X4X4)', points: this.makeCube() },
            { name: 'TORUS RING', points: this.makeTorus() },
            { name: 'FIBONACCI SPHERE', points: this.makeSphere() },
            { name: 'DOUBLE HELIX', points: this.makeHelix() },
            { name: 'PYRAMID MATRIX', points: this.makePyramid() },
            { name: 'COSMIC STARBURST', points: this.makeStarburst() }
        ];

        this.ballSkins = [
            { key: 'ball-tlb', scale: 1.15, name: 'TLB RED' },
            { key: 'blue-ball', scale: 0.72, name: 'CHROME BLUE' },
            { key: 'green-ball', scale: 0.72, name: 'EMERALD' },
            { key: 'doc-ball', scale: 0.68, name: 'RUBY SPECULAR' },
            { key: 'vec-ball', scale: 1.85, name: 'CLASSIC 16PX' }
        ];
        this.skinIndex = 0;

        this.currentIndex = 0;
        this.currentPts = this.formations[0].points.map(p => ({ x: p.x, y: p.y, z: p.z }));
        this.targetPts = this.formations[0].points;

        this.shadowGfx = this.add.graphics().setDepth(3);
        this.balls = [];

        for (let i = 0; i < this.count; i++)
        {
            const sprite = this.add.image(400, 270, this.ballSkins[0].key).setDepth(10 + i);
            this.balls.push(sprite);
        }

        //  3D rotation state (auto-spins + mouse drag control)
        this.rotX = 0.45;
        this.rotY = 0.6;
        this.rotZ = 0.15;
        this.velX = 0.55;
        this.velY = 0.85;
        this.dragging = false;
        this.lastPointerX = 0;
        this.lastPointerY = 0;
        this.morphTimer = 0;

        this.input.on('pointerdown', pointer =>
        {
            this.dragging = true;
            this.dragMoved = false;
            this.lastPointerX = pointer.x;
            this.lastPointerY = pointer.y;
        });

        this.input.on('pointermove', pointer =>
        {
            if (!this.dragging)
            {
                return;
            }

            const dx = pointer.x - this.lastPointerX;
            const dy = pointer.y - this.lastPointerY;

            if (Math.abs(dx) + Math.abs(dy) > 3)
            {
                this.dragMoved = true;
            }

            this.rotY += dx * 0.01;
            this.rotX += dy * 0.01;
            this.lastPointerX = pointer.x;
            this.lastPointerY = pointer.y;
        });

        this.input.on('pointerup', () =>
        {
            if (this.dragging && !this.dragMoved)
            {
                this.setFormation((this.currentIndex + 1) % this.formations.length);
            }
            this.dragging = false;
        });

        const digits = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX' ];
        digits.forEach((keyName, idx) =>
        {
            this.input.keyboard.addKey(keyName).on('down', () => this.setFormation(idx));
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.setFormation((this.currentIndex + 1) % this.formations.length);
        });

        this.input.keyboard.addKey('B').on('down', () => this.cycleSkin());

        //  Bottom controls footer
        this.add.rectangle(400, 584, 800, 32, 0x020617, 0.82).setDepth(900);
        this.add.text(400, 584, 'DRAG: SPIN 3D  |  CLICK / SPACE / 1-6: MORPH SHAPE  |  B: CHANGE BALL SPRITE', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(901);

        this.updateHeader();
    }

    makeCube ()
    {
        const pts = [];
        const step = 74;
        for (let x = 0; x < 4; x++)
        {
            for (let y = 0; y < 4; y++)
            {
                for (let z = 0; z < 4; z++)
                {
                    pts.push({
                        x: (x - 1.5) * step,
                        y: (y - 1.5) * step,
                        z: (z - 1.5) * step
                    });
                }
            }
        }
        return pts;
    }

    makeTorus ()
    {
        const pts = [];
        const rings = 8;
        const segs = 8;
        const R = 128;
        const r = 48;
        for (let i = 0; i < rings; i++)
        {
            const u = (i / rings) * Math.PI * 2;
            for (let j = 0; j < segs; j++)
            {
                const v = (j / segs) * Math.PI * 2;
                pts.push({
                    x: (R + r * Math.cos(v)) * Math.cos(u),
                    y: r * Math.sin(v),
                    z: (R + r * Math.cos(v)) * Math.sin(u)
                });
            }
        }
        return pts;
    }

    makeSphere ()
    {
        const pts = [];
        const golden = Math.PI * (3 - Math.sqrt(5));
        const radius = 148;
        for (let i = 0; i < 64; i++)
        {
            const y = 1 - (i / 63) * 2;
            const r = Math.sqrt(1 - y * y);
            const theta = golden * i;
            pts.push({
                x: Math.cos(theta) * r * radius,
                y: y * radius,
                z: Math.sin(theta) * r * radius
            });
        }
        return pts;
    }

    makeHelix ()
    {
        const pts = [];
        for (let i = 0; i < 64; i++)
        {
            const strand = i % 2;
            const k = Math.floor(i / 2);
            const t = (k / 31) * Math.PI * 4 + strand * Math.PI;
            pts.push({
                x: Math.cos(t) * 112,
                y: (k - 15.5) * 9.5,
                z: Math.sin(t) * 112
            });
        }
        return pts;
    }

    makePyramid ()
    {
        const pts = [];
        //  5 stacked square layers (1 + 4 + 9 + 16 + 25 = 55) + 9 orbiting halo points = 64
        for (let layer = 0; layer < 5; layer++)
        {
            const side = layer + 1;
            const y = -120 + layer * 60;
            const spacing = 64;
            for (let gx = 0; gx < side; gx++)
            {
                for (let gz = 0; gz < side; gz++)
                {
                    pts.push({
                        x: (gx - (side - 1) / 2) * spacing,
                        y,
                        z: (gz - (side - 1) / 2) * spacing
                    });
                }
            }
        }

        for (let i = 0; i < 9; i++)
        {
            const a = (i / 9) * Math.PI * 2;
            pts.push({
                x: Math.cos(a) * 165,
                y: -120,
                z: Math.sin(a) * 165
            });
        }

        return pts;
    }

    makeStarburst ()
    {
        const pts = [];
        const arms = 8;
        const perArm = 8;
        for (let a = 0; a < arms; a++)
        {
            const phi = Math.acos(1 - 2 * (a + 0.5) / arms);
            const theta = Math.PI * (1 + Math.sqrt(5)) * a;
            const dx = Math.sin(phi) * Math.cos(theta);
            const dy = Math.cos(phi);
            const dz = Math.sin(phi) * Math.sin(theta);

            for (let k = 0; k < perArm; k++)
            {
                const dist = 24 + k * 21;
                pts.push({ x: dx * dist, y: dy * dist, z: dz * dist });
            }
        }
        return pts;
    }

    setFormation (index)
    {
        this.currentIndex = index;
        this.targetPts = this.formations[index].points;
        this.morphTimer = 0;
        this.updateHeader();
    }

    cycleSkin ()
    {
        this.skinIndex = (this.skinIndex + 1) % this.ballSkins.length;
        const skin = this.ballSkins[this.skinIndex];
        for (let i = 0; i < this.balls.length; i++)
        {
            this.balls[i].setTexture(skin.key);
        }
        this.updateHeader();
    }

    updateHeader ()
    {
        const f = this.formations[this.currentIndex];
        const s = this.ballSkins[this.skinIndex];
        this.shapeText.setText(`SHAPE ${this.currentIndex + 1}/6: ${f.name}   |   SPRITE: ${s.name}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.floor.x = 400 + Math.sin(time * 0.0011) * 34;

        //  Auto-morph every 5 seconds unless dragging
        this.morphTimer += dt;
        if (!this.dragging && this.morphTimer > 5.0)
        {
            this.setFormation((this.currentIndex + 1) % this.formations.length);
        }

        if (!this.dragging)
        {
            this.rotX += this.velX * dt;
            this.rotY += this.velY * dt;
            this.rotZ += 0.22 * dt;
        }

        //  Smoothly interpolate every 3D point toward the active formation
        const lerpRate = 1 - Math.exp(-5.5 * dt);
        for (let i = 0; i < this.count; i++)
        {
            const c = this.currentPts[i];
            const t = this.targetPts[i];
            c.x += (t.x - c.x) * lerpRate;
            c.y += (t.y - c.y) * lerpRate;
            c.z += (t.z - c.z) * lerpRate;
        }

        const cosX = Math.cos(this.rotX);
        const sinX = Math.sin(this.rotX);
        const cosY = Math.cos(this.rotY);
        const sinY = Math.sin(this.rotY);
        const cosZ = Math.cos(this.rotZ);
        const sinZ = Math.sin(this.rotZ);

        const fov = 460;
        const camZ = 480;
        const centerX = 400;
        const centerY = 286 + Math.sin(time * 0.0022) * 10;
        const baseScale = this.ballSkins[this.skinIndex].scale;

        const sg = this.shadowGfx;
        sg.clear();

        for (let i = 0; i < this.count; i++)
        {
            const p = this.currentPts[i];

            //  Rotate around X, Y, then Z
            const y1 = p.y * cosX - p.z * sinX;
            const z1 = p.y * sinX + p.z * cosX;

            const x2 = p.x * cosY + z1 * sinY;
            const z2 = -p.x * sinY + z1 * cosY;

            const x3 = x2 * cosZ - y1 * sinZ;
            const y3 = x2 * sinZ + y1 * cosZ;

            const depth = camZ + z2;
            const persp = fov / depth;

            const sx = centerX + x3 * persp;
            const sy = centerY + y3 * persp;

            const ball = this.balls[i];
            ball.x = sx;
            ball.y = sy;
            ball.setScale(baseScale * persp * 1.08);

            //  Painters algorithm: nearer balls get higher depth
            ball.setDepth(400 - Math.round(z2));

            //  Subtle depth shading for far-side balls
            const shade = Phaser.Math.Clamp(Math.round(175 + ((200 - z2) / 400) * 80), 120, 255);
            ball.setTint(Phaser.Display.Color.GetColor(shade, shade, shade));

            //  Project elliptical shadow onto the scrolling checker floor
            const floorY = 472 + z2 * 0.24;
            const shadowAlpha = Phaser.Math.Clamp(0.28 * persp, 0.08, 0.34);
            sg.fillStyle(0x020617, shadowAlpha);
            sg.fillEllipse(sx, floorY, 26 * persp, 9 * persp);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#040717',
    scene: Example
};

const game = new Phaser.Game(config);
