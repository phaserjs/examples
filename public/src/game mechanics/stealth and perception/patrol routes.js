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
        //  Tactical courtyard & subtle floor grid
        this.add.image(400, 300, 'bg').setTint(0x485a7a);
        this.add.grid(400, 305, 740, 470, 40, 40, 0x0f172a, 0.3, 0x64748b, 0.22);

        //  Predictable 4-waypoint rectangular patrol route
        this.waypoints = [
            new Phaser.Math.Vector2(150, 145), new Phaser.Math.Vector2(650, 145),
            new Phaser.Math.Vector2(650, 455), new Phaser.Math.Vector2(150, 455)
        ];

        this.routeGfx = this.add.graphics().setDepth(2);
        this.coneGfx = this.add.graphics().setDepth(3);
        this.drawPatrolRoute();

        //  Central cover crates & respawning loot along the outer loop
        this.add.image(365, 295, 'crate').setDepth(4);
        this.add.image(435, 295, 'crate').setDepth(4);

        this.lootSpots = [ [ 400, 455 ], [ 650, 300 ], [ 400, 145 ], [ 150, 300 ] ];
        this.lootIdx = 0;
        this.loot = this.add.image(400, 455, 'diamond').setScale(1.4).setDepth(4);
        this.tweens.add({ targets: this.loot, scale: 1.58, duration: 750, yoyo: true, repeat: -1 });

        //  Patrolling guard & sneaking assassin
        this.guard = this.add.image(300, 145, 'monsters', 'guard').setScale(0.74).setDepth(6);
        this.guardAlert = this.add.text(0, 0, '!', {
            fontFamily: 'Arial', fontSize: '32px', fontStyle: 'bold',
            color: '#f87171', stroke: '#1f0909', strokeThickness: 6
        }).setOrigin(0.5).setDepth(10).setVisible(false);

        this.playerRing = this.add.ellipse(400, 395, 42, 14, 0x38bdf8, 0.28).setStrokeStyle(2, 0x38bdf8, 0.85).setDepth(5);
        this.player = this.add.image(400, 365, 'monsters', 'assassin').setScale(0.66).setDepth(6);
        this.goTag = this.add.text(400, 320, 'SAFE — GO!', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#071412dd', padding: { x: 7, y: 3 }
        }).setOrigin(0.5).setDepth(10);

        this.emitter = this.add.particles(0, 0, 'flares', {
            frame: 'blue', speed: { min: 45, max: 130 }, scale: { start: 0.35, end: 0 },
            lifespan: 420, blendMode: 'ADD', emitting: false
        }).setDepth(9);

        //  Header, score, Loop / Ping-Pong toggle & footer
        this.add.text(400, 26, 'Patrol Routes', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.score = 0;
        this.scoreText = this.add.text(24, 26, 'LOOT: 0', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0b1220e0', padding: { x: 10, y: 5 }
        }).setOrigin(0, 0.5).setDepth(20);

        this.pingPong = false;
        this.modeBtn = this.add.text(776, 26, 'Pattern: LOOP', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#0f172a', backgroundColor: '#facc15', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        this.modeBtn.on('pointerdown', (ptr, lx, ly, evt) =>
        {
            evt.stopPropagation();
            this.pingPong = !this.pingPong;
            this.modeBtn.setText(this.pingPong ? 'Pattern: PING-PONG' : 'Pattern: LOOP');
        });

        this.add.text(400, 572, 'Arrows / WASD or Click to time the patrol gap and snatch loot  |  Toggle Loop / Ping-Pong', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
        this.moveTarget = null;
        this.patrolU = 0.25;
        this.patrolDir = 1;

        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 52 || ptr.y > 548) return;
            this.manual = true;
            this.moveTarget = { x: ptr.x, y: ptr.y };
        });
    }

    drawPatrolRoute ()
    {
        const g = this.routeGfx;
        g.clear();
        for (let i = 0; i < this.waypoints.length; i++)
        {
            const a = this.waypoints[i];
            const b = this.waypoints[(i + 1) % this.waypoints.length];
            g.lineStyle(2, 0x94a3b8, 0.8);
            for (let s = 0; s < 16; s += 2)
            {
                g.lineBetween(
                    Phaser.Math.Linear(a.x, b.x, s / 16), Phaser.Math.Linear(a.y, b.y, s / 16),
                    Phaser.Math.Linear(a.x, b.x, (s + 1) / 16), Phaser.Math.Linear(a.y, b.y, (s + 1) / 16)
                );
            }
            g.fillStyle(0x1e293b, 1).fillCircle(a.x, a.y, 14).lineStyle(2, 0xfacc15, 0.95).strokeCircle(a.x, a.y, 14);
            this.add.text(a.x, a.y, `W${i + 1}`, {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#facc15'
            }).setOrigin(0.5).setDepth(3);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.patrolU += 0.44 * dt * this.patrolDir;

        if (this.pingPong)
        {
            if (this.patrolU >= 3) { this.patrolU = 3; this.patrolDir = -1; }
            else if (this.patrolU <= 0) { this.patrolU = 0; this.patrolDir = 1; }
        }
        else
        {
            this.patrolU = ((this.patrolU % 4) + 4) % 4;
            this.patrolDir = 1;
        }

        const seg = Math.floor(this.patrolU) % 4;
        const frac = this.patrolU - Math.floor(this.patrolU);
        const a = this.waypoints[seg];
        const b = this.waypoints[(seg + 1) % 4];
        const gx = Phaser.Math.Linear(a.x, b.x, frac);
        const gy = Phaser.Math.Linear(a.y, b.y, frac);
        const facing = Math.atan2((b.y - a.y) * this.patrolDir, (b.x - a.x) * this.patrolDir);

        this.guard.setPosition(gx, gy);
        if (Math.abs(Math.cos(facing)) > 0.2) this.guard.setFlipX(Math.cos(facing) < 0);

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
            const ty = gy < 250 ? 430 : 352;
            const dy = ty - this.player.y;
            if (Math.abs(dy) > 4) vy = Math.sign(dy) * 0.7;
            this.player.x = Phaser.Math.Linear(this.player.x, 400, dt * 3);
        }

        const pSpeed = this.manual ? 200 : 140;
        this.player.setPosition(
            Phaser.Math.Clamp(this.player.x + vx * pSpeed * dt, 70, 730),
            Phaser.Math.Clamp(this.player.y + vy * pSpeed * dt, 85, 515)
        );
        this.playerRing.setPosition(this.player.x, this.player.y + 28);
        if (Math.abs(vx) > 0.1) this.player.setFlipX(vx < 0);

        //  Directional vision cone & safe-window check
        const dx = this.player.x - gx;
        const dy = this.player.y - gy;
        const dist = Math.hypot(dx, dy);
        const spotted = dist < 175 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - facing)) < 0.42;

        this.coneGfx.clear();
        const col = spotted ? 0xef4444 : 0xfacc15;
        this.coneGfx.fillStyle(col, spotted ? 0.34 : 0.24).slice(gx, gy, 175, facing - 0.42, facing + 0.42, false)
            .fillPath().lineStyle(2, col, 0.85).strokePath();

        this.guardAlert.setPosition(gx, gy - 50).setVisible(spotted);
        this.goTag.setPosition(this.player.x, this.player.y - 44).setVisible(dist > 235 || spotted)
            .setText(spotted ? 'SPOTTED!' : 'SAFE — GO!').setColor(spotted ? '#f87171' : '#4ade80');

        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.loot.x, this.loot.y) < 38)
        {
            this.score++;
            this.scoreText.setText(`LOOT: ${this.score}`);
            this.emitter.explode(14, this.loot.x, this.loot.y);
            this.lootIdx = (this.lootIdx + 1) % this.lootSpots.length;
            this.loot.setPosition(this.lootSpots[this.lootIdx][0], this.lootSpots[this.lootIdx][1]);
        }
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
