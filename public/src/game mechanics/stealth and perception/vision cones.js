class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Textured stone courtyard & subtle tactical floor grid
        this.add.image(400, 300, 'bg').setTint(0x4d5f80);
        this.add.grid(400, 305, 760, 480, 40, 40, 0x0f172a, 0.3, 0x64748b, 0.22);

        //  Cover crates that physically block guard line-of-sight rays
        this.obstacles = [];
        for (const [ cx, cy ] of [ [ 305, 265 ], [ 455, 420 ], [ 525, 175 ] ])
        {
            this.add.image(cx, cy, 'crate').setDepth(4);
            this.obstacles.push(new Phaser.Geom.Rectangle(cx - 32, cy - 32, 64, 64));
        }

        this.goal = this.add.image(690, 465, 'diamond').setScale(1.4).setDepth(4);
        this.tweens.add({ targets: this.goal, y: 455, duration: 900, yoyo: true, repeat: -1 });

        this.coneGfx = this.add.graphics().setDepth(2);

        //  Two guards sweeping overlapping corridors
        this.guards = [
            { x: 165, y: 195, base: 0.44, sweep: 0.36, speed: 1.1, phase: 0.0, range: 325, fov: 0.36, spotted: false },
            { x: 635, y: 295, base: Math.PI - 0.04, sweep: 0.34, speed: 1.0, phase: 0.0, range: 325, fov: 0.38, spotted: false }
        ];

        for (const g of this.guards)
        {
            g.sprite = this.add.image(g.x, g.y, 'monsters', 'guard').setScale(0.76).setDepth(5);
            g.alert = this.add.text(g.x, g.y - 54, '!', {
                fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold',
                color: '#f87171', stroke: '#1f0909', strokeThickness: 6
            }).setOrigin(0.5).setDepth(10).setVisible(false);
        }

        //  Sneaking player assassin + crisp cyan foot marker
        this.playerRing = this.add.ellipse(435, 330, 42, 16, 0x38bdf8, 0.3).setStrokeStyle(2, 0x38bdf8, 0.85).setDepth(5);
        this.player = this.add.image(435, 298, 'monsters', 'assassin').setScale(0.68).setDepth(6);
        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'red', speed: { min: 40, max: 115 }, scale: { start: 0.35, end: 0 },
            lifespan: 400, blendMode: 'ADD', emitting: false
        }).setDepth(9);

        //  Header, live status pill & footer
        this.add.text(400, 26, 'Vision Cones', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(24, 26, 'HIDDEN', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0b1220e0', padding: { x: 10, y: 5 }
        }).setOrigin(0, 0.5).setDepth(20);

        this.add.text(400, 572, 'Arrows / WASD or Click to sneak behind crates  |  Raycasted Geom.Intersects vision cones', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.moveTarget = null;
        this.demoT = 0;

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 52 || ptr.y > 548) return;
            this.manual = true;
            this.moveTarget = { x: ptr.x, y: ptr.y };
        });
    }

    castRay (ox, oy, angle, maxDist)
    {
        const ray = new Phaser.Geom.Line(ox, oy, ox + Math.cos(angle) * maxDist, oy + Math.sin(angle) * maxDist);
        let bx = ray.x2;
        let by = ray.y2;
        let bestSq = maxDist * maxDist;

        for (const rect of this.obstacles)
        {
            for (const p of Phaser.Geom.Intersects.GetLineToRectangle(ray, rect))
            {
                const dSq = (p.x - ox) * (p.x - ox) + (p.y - oy) * (p.y - oy);
                if (dSq < bestSq) { bestSq = dSq; bx = p.x; by = p.y; }
            }
        }
        return { x: bx, y: by, dist: Math.sqrt(bestSq) };
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

        if (vx !== 0 || vy !== 0) { this.manual = true; this.moveTarget = null; }
        else if (this.manual && this.moveTarget)
        {
            const dx = this.moveTarget.x - this.player.x;
            const dy = this.moveTarget.y - this.player.y;
            const d = Math.hypot(dx, dy);
            if (d > 6) { vx = dx / d; vy = dy / d; }
            else { this.moveTarget = null; }
        }
        else if (!this.manual)
        {
            //  Auto-demo: starts inside Guard 2's cone (SPOTTED!), then slips behind cover crates
            this.demoT = (this.demoT + dt) % 6;
            const tx = this.demoT < 1.8 ? 445 : (this.demoT < 4.2 ? 360 : 445);
            const ty = this.demoT < 1.8 ? 305 : (this.demoT < 4.2 ? 430 : 305);
            vx = (tx - this.player.x) * 0.04;
            vy = (ty - this.player.y) * 0.04;
        }

        const speed = this.manual ? 195 : 135;
        const nx = Phaser.Math.Clamp(this.player.x + vx * speed * dt, 50, 750);
        const ny = Phaser.Math.Clamp(this.player.y + vy * speed * dt, 85, 520);

        if (!this.obstacles.some((r) => Phaser.Geom.Rectangle.Contains(r, nx, ny)))
        {
            this.player.setPosition(nx, ny);
        }
        this.playerRing.setPosition(this.player.x, this.player.y + 30);
        if (Math.abs(vx) > 0.08) this.player.setFlipX(vx < 0);

        //  Draw raycasted vision cones & test player visibility
        this.coneGfx.clear();
        let anySpotted = false;

        for (const g of this.guards)
        {
            const angle = g.base + Math.sin(time * 0.001 * g.speed + g.phase) * g.sweep;
            g.sprite.setFlipX(Math.cos(angle) < 0);

            const dx = this.player.x - g.x;
            const dy = this.player.y - g.y;
            const dist = Math.hypot(dx, dy);
            const toP = Math.atan2(dy, dx);
            const seen = dist < g.range && Math.abs(Phaser.Math.Angle.Wrap(toP - angle)) < g.fov
                && this.castRay(g.x, g.y, toP, dist).dist >= dist - 8;

            if (seen && !g.spotted) this.emitter.explode(10, g.x, g.y - 36);
            g.spotted = seen;
            g.alert.setVisible(seen);
            if (seen) anySpotted = true;

            const pts = [ { x: g.x, y: g.y } ];
            for (let i = 0; i <= 26; i++)
            {
                pts.push(this.castRay(g.x, g.y, angle - g.fov + (g.fov * 2 * i) / 26, g.range));
            }

            const color = seen ? 0xef4444 : 0xfacc15;
            this.coneGfx.fillStyle(color, seen ? 0.34 : 0.24).fillPoints(pts, true);
            this.coneGfx.lineStyle(2, color, seen ? 0.92 : 0.68).strokePoints(pts, true);
        }

        this.player.setTint(anySpotted ? 0xff9999 : 0xffffff);
        this.statusText.setText(anySpotted ? 'SPOTTED!' : 'HIDDEN').setColor(anySpotted ? '#f87171' : '#4ade80');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
