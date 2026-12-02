class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x232946);
        this.add.grid(400, 300, 720, 440, 40, 40, 0x0b1020, 0.55, 0x1e293b, 0.8);

        //  Laser emitter on left wall
        this.emitter = { x: 86, y: 320 };
        this.add.rectangle(66, 320, 44, 34, 0x334155).setStrokeStyle(3, 0xf43f5e).setDepth(6);
        this.add.circle(86, 320, 7, 0xff4d6d).setDepth(7);

        //  Central opaque blocker pillar forcing redirection around it
        this.blocker = new Phaser.Geom.Rectangle(370, 260, 68, 120);
        this.add.image(404, 290, 'block').setDisplaySize(64, 60).setTint(0x475569).setDepth(5);
        this.add.image(404, 350, 'block').setDisplaySize(64, 60).setTint(0x475569).setDepth(5);

        //  Target crystal receiver
        this.target = { x: 580, y: 440, r: 28 };
        this.targetSprite = this.add.image(this.target.x, this.target.y, 'diamond').setScale(1.7).setDepth(7);

        //  Three interactive rotatable mirrors (angles chosen so -45°, -45°, +45° routes cleanly to target)
        this.mirrors = [
            { x: 250, y: 320, angle: -Math.PI / 4, half: 34 },
            { x: 250, y: 155, angle: -Math.PI / 4, half: 34 },
            { x: 580, y: 155, angle: 0.25, half: 34 }
        ];

        this.mirrors.forEach((m, idx) =>
        {
            const pad = this.add.circle(m.x, m.y, 34, 0x1e293b, 0.55)
                .setStrokeStyle(2, 0x38bdf8, 0.65)
                .setInteractive({ useHandCursor: true })
                .setDepth(4);
            pad.on('pointerdown', (pointer) =>
            {
                this.manual = true;
                const step = pointer.rightButtonDown() ? -Math.PI / 12 : Math.PI / 12;
                m.angle += step;
            });
            this.add.text(m.x, m.y + 42, `M${idx + 1}`, {
                fontFamily: 'monospace', fontSize: '12px', color: '#94a3b8'
            }).setOrigin(0.5).setDepth(4);
        });

        this.beamGfx = this.add.graphics().setDepth(9);
        this.mirrorGfx = this.add.graphics().setDepth(10);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 20, max: 90 },
            scale: { start: 0.25, end: 0 },
            lifespan: 260,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        this.add.text(400, 28, 'Light / Laser Redirection', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d1a', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 68, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 568, 'Click any mirror (M1–M3) to rotate it 15° and steer the laser beam into the crystal receiver', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.manual = false;
        this.demoT = 0;
        this.sparkTick = 0;
    }

    raySegment (ox, oy, dx, dy, x1, y1, x2, y2)
    {
        const sx = x2 - x1;
        const sy = y2 - y1;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-6) return null;
        const t = ((x1 - ox) * sy - (y1 - oy) * sx) / denom;
        const u = ((x1 - ox) * dy - (y1 - oy) * dx) / denom;
        if (t > 2 && u >= 0 && u <= 1) return { t, x: ox + dx * t, y: oy + dy * t };
        return null;
    }

    update (time, delta)
    {
        //  Auto-demo smoothly sweeps Mirror 3 onto +45° lock and holds so the beam hits the crystal!
        if (!this.manual)
        {
            this.demoT = (this.demoT + delta * 0.001) % 4.5;
            const k = Phaser.Math.Clamp(this.demoT / 0.7, 0, 1);
            const eased = Phaser.Math.Easing.Cubic.Out(k);
            const settle = this.demoT < 3.4 ? eased : 1 - Phaser.Math.Clamp((this.demoT - 3.4) / 1.1, 0, 1);
            this.mirrors[2].angle = Phaser.Math.Linear(0.22, Math.PI / 4, settle);
        }

        //  Trace laser with vector reflection across up to 6 bounces
        let ox = this.emitter.x;
        let oy = this.emitter.y;
        let dx = 1;
        let dy = 0;
        const pts = [ { x: ox, y: oy } ];
        let hitTarget = false;

        const walls = [
            [ 40, 80, 760, 80 ], [ 760, 80, 760, 520 ], [ 760, 520, 40, 520 ], [ 40, 520, 40, 80 ],
            [ this.blocker.left, this.blocker.top, this.blocker.right, this.blocker.top ],
            [ this.blocker.right, this.blocker.top, this.blocker.right, this.blocker.bottom ],
            [ this.blocker.right, this.blocker.bottom, this.blocker.left, this.blocker.bottom ],
            [ this.blocker.left, this.blocker.bottom, this.blocker.left, this.blocker.top ]
        ];

        for (let bounce = 0; bounce < 6; bounce++)
        {
            let best = null;
            let bestMirror = null;

            for (const m of this.mirrors)
            {
                const cx = Math.cos(m.angle) * m.half;
                const cy = Math.sin(m.angle) * m.half;
                const hit = this.raySegment(ox, oy, dx, dy, m.x - cx, m.y - cy, m.x + cx, m.y + cy);
                if (hit && (!best || hit.t < best.t)) { best = hit; bestMirror = m; }
            }

            for (const w of walls)
            {
                const hit = this.raySegment(ox, oy, dx, dy, w[0], w[1], w[2], w[3]);
                if (hit && (!best || hit.t < best.t)) { best = hit; bestMirror = null; }
            }

            //  Check intersection with circular target crystal
            const fx = ox - this.target.x;
            const fy = oy - this.target.y;
            const b = 2 * (fx * dx + fy * dy);
            const c = fx * fx + fy * fy - this.target.r * this.target.r;
            const disc = b * b - 4 * c;
            if (disc >= 0)
            {
                const tHit = (-b - Math.sqrt(disc)) / 2;
                if (tHit > 2 && (!best || tHit < best.t))
                {
                    pts.push({ x: ox + dx * tHit, y: oy + dy * tHit });
                    hitTarget = true;
                    break;
                }
            }

            if (!best) break;
            pts.push({ x: best.x, y: best.y });
            if (!bestMirror) break;

            //  Reflect: r = d - 2(d · n)n
            const nx = -Math.sin(bestMirror.angle);
            const ny = Math.cos(bestMirror.angle);
            const dot = dx * nx + dy * ny;
            dx = dx - 2 * dot * nx;
            dy = dy - 2 * dot * ny;
            ox = best.x;
            oy = best.y;
        }

        //  Draw glowing multi-pass laser beam & target pulse
        const bg = this.beamGfx;
        bg.clear();
        const beamCol = hitTarget ? 0x4ade80 : 0xf43f5e;
        bg.lineStyle(12, beamCol, 0.25);
        this.strokePolyline(bg, pts);
        bg.lineStyle(5, beamCol, 0.85);
        this.strokePolyline(bg, pts);
        bg.lineStyle(2, 0xffffff, 1);
        this.strokePolyline(bg, pts);

        bg.lineStyle(3, hitTarget ? 0x4ade80 : 0x64748b, 0.9);
        bg.strokeCircle(this.target.x, this.target.y, this.target.r + (hitTarget ? Math.sin(time * 0.01) * 5 + 4 : 0));

        //  Draw crisp silver mirror blades
        const mg = this.mirrorGfx;
        mg.clear();
        for (const m of this.mirrors)
        {
            const cx = Math.cos(m.angle) * m.half;
            const cy = Math.sin(m.angle) * m.half;
            mg.lineStyle(7, 0x38bdf8, 0.45);
            mg.lineBetween(m.x - cx, m.y - cy, m.x + cx, m.y + cy);
            mg.lineStyle(3, 0xf8fafc, 1);
            mg.lineBetween(m.x - cx, m.y - cy, m.x + cx, m.y + cy);
        }

        this.sparkTick += delta;
        if (this.sparkTick > 90 && pts.length > 1)
        {
            this.sparkTick = 0;
            const end = pts[pts.length - 1];
            this.sparks.explode(hitTarget ? 5 : 2, end.x, end.y);
        }

        this.targetSprite.setTint(hitTarget ? 0x86efac : 0x94a3b8);
        this.statusText.setText(hitTarget ? 'RECEIVER CHARGED — BEAM LOCKED!' : 'ROTATE MIRRORS TO ALIGN BEAM WITH CRYSTAL')
            .setColor(hitTarget ? '#4ade80' : '#fb7185');
    }

    strokePolyline (gfx, pts)
    {
        gfx.beginPath();
        gfx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) gfx.lineTo(pts[i].x, pts[i].y);
        gfx.strokePath();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
