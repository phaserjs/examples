//  Amiga Boing Ball Tribute — real-time 3D spherical-mapped checkered Boing Ball bouncing across
//  the iconic purple Amiga grid wall and scrolling perspective blue raster floor.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('blue-floor', 'assets/demoscene/blue-raster-floor.png');
        this.load.image('wayne', 'assets/fonts/retro/wayne-3d.png');
    }

    create ()
    {
        this.cache.bitmapFont.add('wayne', Phaser.GameObjects.RetroFont.Parse(this, {
            image: 'wayne',
            width: 32,
            height: 32,
            chars: Phaser.GameObjects.RetroFont.TEXT_SET2,
            charsPerRow: 10
        }));

        //  Classic Amiga grey-lavender backroom + perspective purple grid wall
        const bg = this.add.graphics().setDepth(0);
        bg.fillStyle(0x888894, 1);
        bg.fillRect(0, 0, 800, 468);

        //  Perspective grid lines on the Amiga back wall
        bg.lineStyle(2, 0xa820a8, 0.9);
        const gridLeft = 96;
        const gridRight = 704;
        const gridTop = 76;
        const gridBottom = 456;
        const cols = 12;
        const rows = 9;

        for (let c = 0; c <= cols; c++)
        {
            const x = Phaser.Math.Linear(gridLeft, gridRight, c / cols);
            bg.lineBetween(x, gridTop, x, gridBottom);
        }
        for (let r = 0; r <= rows; r++)
        {
            const y = Phaser.Math.Linear(gridTop, gridBottom, r / rows);
            bg.lineBetween(gridLeft, y, gridRight, y);
        }

        //  Perspective floor extension connecting grid bottom to front edge
        bg.fillStyle(0x6e6e7c, 1);
        bg.fillRect(0, 456, 800, 144);

        //  Seamless blue raster floor gradient sheen across the bottom perspective floor
        this.add.image(400, 520, 'blue-floor')
            .setDisplaySize(800, 128)
            .setAlpha(0.32)
            .setDepth(1);

        //  Dynamic perspective floor grid lines (scroll smoothly toward viewer)
        this.floorGrid = this.add.graphics().setDepth(2);
        this.floorScroll = 0;
        this.gridMeta = { left: gridLeft, right: gridRight, bottom: gridBottom, cols };

        //  Isometric 3D retro title banner
        this.add.bitmapText(400, 38, 'wayne', 'AMIGA BOING BALL')
            .setOrigin(0.5)
            .setScale(1.25)
            .setDepth(10);

        //  Color schemes for the Boing Ball (cycle with C)
        this.schemes = [
            { name: 'CLASSIC AMIGA RED', a: [ 235, 34, 34 ], b: [ 248, 248, 252 ] },
            { name: 'PHASER CYAN GOLD', a: [ 20, 184, 240 ], b: [ 250, 212, 48 ] },
            { name: 'SYNTHWAVE NEON', a: [ 236, 42, 165 ], b: [ 56, 232, 255 ] }
        ];
        this.schemeIndex = 0;

        //  Dynamic Graphics layers for wall shadow + 3D spherical Boing Ball
        this.shadowGfx = this.add.graphics().setDepth(4);
        this.ballGfx = this.add.graphics().setDepth(5);

        //  Ball kinematics (parabolic gravity + classic wall spin-reversal)
        this.radius = 104;
        this.ballX = 320;
        this.ballY = 230;
        this.vx = 230;
        this.vy = -120;
        this.gravity = 940;
        this.floorY = 478;
        this.spinAngle = 0;
        this.spinSpeed = 2.6;
        this.tilt = -0.28; //  Classic 16-degree Amiga Boing tilt

        //  HUD footer
        this.add.rectangle(400, 584, 800, 32, 0x0f172a, 0.88).setDepth(20);
        this.hudText = this.add.text(400, 584, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(21);

        this.updateHud();

        //  Interactive controls: click or Space to kick/bounce, Left/Right spin, C color scheme
        this.input.on('pointerdown', pointer =>
        {
            const dx = this.ballX - pointer.x;
            this.vx = Phaser.Math.Clamp(dx * 2.2, -380, 380);
            if (Math.abs(this.vx) < 120)
            {
                this.vx = this.vx < 0 ? -210 : 210;
            }
            this.vy = -560;
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.vy = -590;
        });

        this.input.keyboard.addKey('LEFT').on('down', () =>
        {
            this.spinSpeed = Math.max(-7, this.spinSpeed - 1.1);
        });

        this.input.keyboard.addKey('RIGHT').on('down', () =>
        {
            this.spinSpeed = Math.min(7, this.spinSpeed + 1.1);
        });

        this.input.keyboard.addKey('C').on('down', () =>
        {
            this.schemeIndex = (this.schemeIndex + 1) % this.schemes.length;
            this.updateHud();
        });
    }

    updateHud ()
    {
        const sc = this.schemes[this.schemeIndex];
        this.hudText.setText(
            `STYLE: ${sc.name}  |  CLICK / SPACE: BOUNCE  |  LEFT/RIGHT: SPIN  |  C: COLOR`
        );
    }

    drawBoingBall ()
    {
        const cx = this.ballX;
        const cy = this.ballY;
        const R = this.radius;

        //  Classic offset drop shadow cast onto the back grid wall
        const sg = this.shadowGfx;
        sg.clear();
        sg.fillStyle(0x1a1426, 0.42);
        sg.fillCircle(cx + 46, cy + 16, R * 0.96);

        //  Floor contact shadow darkening as the ball approaches the floor
        const heightNorm = Phaser.Math.Clamp((this.floorY - cy) / 300, 0, 1);
        sg.fillStyle(0x090d1a, 0.45 * (1 - heightNorm * 0.65));
        sg.fillEllipse(cx + 12, 502, R * (1.5 - heightNorm * 0.55), 24 * (1 - heightNorm * 0.4));

        //  Render spherical latitude/longitude checker quads with directional shading
        const g = this.ballGfx;
        g.clear();

        const latBands = 8;
        const lonBands = 16;
        const cosTilt = Math.cos(this.tilt);
        const sinTilt = Math.sin(this.tilt);
        const scheme = this.schemes[this.schemeIndex];

        //  Light coming from front-top-left
        const lx = -0.35;
        const ly = -0.45;
        const lz = 0.82;

        const projectPoint = (lat, lon) =>
        {
            const cosLat = Math.cos(lat);
            const sx = cosLat * Math.sin(lon);
            const sy = Math.sin(lat);
            const sz = cosLat * Math.cos(lon);

            //  Tilt ball axis in the XY plane
            const tx = sx * cosTilt - sy * sinTilt;
            const ty = sx * sinTilt + sy * cosTilt;
            return { x: tx, y: ty, z: sz };
        };

        for (let i = 0; i < latBands; i++)
        {
            const lat0 = -Math.PI * 0.5 + (i / latBands) * Math.PI;
            const lat1 = -Math.PI * 0.5 + ((i + 1) / latBands) * Math.PI;
            const latMid = (lat0 + lat1) * 0.5;

            for (let j = 0; j < lonBands; j++)
            {
                const lon0 = this.spinAngle + (j / lonBands) * Math.PI * 2;
                const lon1 = this.spinAngle + ((j + 1) / lonBands) * Math.PI * 2;
                const lonMid = (lon0 + lon1) * 0.5;

                const center = projectPoint(latMid, lonMid);
                if (center.z < -0.14)
                {
                    continue;
                }

                const p00 = projectPoint(lat0, lon0);
                const p10 = projectPoint(lat0, lon1);
                const p11 = projectPoint(lat1, lon1);
                const p01 = projectPoint(lat1, lon0);

                //  Lambertian lighting + subtle ambient lift
                const dot = Math.max(0, center.x * lx + center.y * ly + center.z * lz);
                const shade = 0.42 + dot * 0.62;
                const base = ((i + j) & 1) === 0 ? scheme.a : scheme.b;

                const r = Phaser.Math.Clamp(Math.round(base[0] * shade), 0, 255);
                const gr = Phaser.Math.Clamp(Math.round(base[1] * shade), 0, 255);
                const b = Phaser.Math.Clamp(Math.round(base[2] * shade), 0, 255);
                const col = Phaser.Display.Color.GetColor(r, gr, b);

                g.fillStyle(col, 1);
                g.beginPath();
                g.moveTo(cx + p00.x * R, cy + p00.y * R);
                g.lineTo(cx + p10.x * R, cy + p10.y * R);
                g.lineTo(cx + p11.x * R, cy + p11.y * R);
                g.lineTo(cx + p01.x * R, cy + p01.y * R);
                g.closePath();
                g.fillPath();
            }
        }

        //  Subtle glossy highlight + crisp silhouette rim
        g.fillStyle(0xffffff, 0.16);
        g.fillCircle(cx - R * 0.32, cy - R * 0.34, R * 0.24);
        g.lineStyle(2, 0x1e1b2e, 0.45);
        g.strokeCircle(cx, cy, R);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.vy += this.gravity * dt;
        this.ballX += this.vx * dt;
        this.ballY += this.vy * dt;

        //  Wall bounces reverse spin direction just like the 1984 Amiga Boing Ball
        if (this.ballX - this.radius < 72)
        {
            this.ballX = 72 + this.radius;
            this.vx = Math.abs(this.vx);
            this.spinSpeed = Math.abs(this.spinSpeed);
        }
        else if (this.ballX + this.radius > 728)
        {
            this.ballX = 728 - this.radius;
            this.vx = -Math.abs(this.vx);
            this.spinSpeed = -Math.abs(this.spinSpeed);
        }

        if (this.ballY + this.radius > this.floorY)
        {
            this.ballY = this.floorY - this.radius;
            this.vy = -575;
        }
        else if (this.ballY - this.radius < 82)
        {
            this.ballY = 82 + this.radius;
            this.vy = Math.abs(this.vy) * 0.7;
        }

        this.spinAngle += this.spinSpeed * dt;
        this.floorScroll = (this.floorScroll + dt * 0.65) % 1;

        this.drawFloorGrid();
        this.drawBoingBall();
    }

    drawFloorGrid ()
    {
        const fg = this.floorGrid;
        const m = this.gridMeta;
        fg.clear();
        fg.lineStyle(2, 0xa820a8, 0.85);

        for (let c = 0; c <= m.cols; c++)
        {
            const topX = Phaser.Math.Linear(m.left, m.right, c / m.cols);
            const botX = Phaser.Math.Linear(-24, 824, c / m.cols);
            fg.lineBetween(topX, m.bottom, botX, 568);
        }

        for (let r = 0; r < 5; r++)
        {
            const t = (r + this.floorScroll) / 5;
            const p = t * t;
            const y = Phaser.Math.Linear(m.bottom, 568, p);
            const lx = Phaser.Math.Linear(m.left, -24, p);
            const rx = Phaser.Math.Linear(m.right, 824, p);
            fg.lineBetween(lx, y, rx, y);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    pixelArt: true,
    backgroundColor: '#888894',
    scene: Example
};

const game = new Phaser.Game(config);
