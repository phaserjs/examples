class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('ghost', 'assets/sprites/ghost.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('spike', 'assets/sprites/spikedball.png');
    }

    create ()
    {
        this.roomW = 800;
        this.roomH = 600;
        this.roomX = 0;
        this.roomY = 0;
        this.flipping = false;
        this.manual = false;
        this.demoStep = 0;
        this.enemies = [];

        this.rooms = [
            [
                { name: '1-1 Stone Hall', tint: 0x5c76a3, doors: { e: true, s: true } },
                { name: '2-1 Slime Lair', tint: 0x3d7d66, doors: { w: true, s: true } }
            ],
            [
                { name: '1-2 Star Vault', tint: 0x6756a3, doors: { n: true, e: true } },
                { name: '2-2 Ghost Shrine', tint: 0x8a4b76, doors: { n: true, w: true } }
            ]
        ];

        //  Build 2x2 grid of single-screen rooms (1600 x 1200 world)
        for (let ry = 0; ry < 2; ry++)
        {
            for (let rx = 0; rx < 2; rx++)
            {
                this.buildRoom(rx, ry, this.rooms[ry][rx]);
            }
        }

        //  Camera snaps/flips between discrete 800x600 screens
        this.cameras.main.setBounds(0, 0, this.roomW * 2, this.roomH * 2);
        this.cameras.main.setScroll(0, 0);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.player = this.add.sprite(610, 300, 'player', 4).setScale(1.25).setDepth(10);

        //  Fixed HUD + interactive 2x2 minimap
        this.add.text(400, 26, 'Flip-Screen Rooms', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0d111a',
            strokeThickness: 5
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.roomBadge = this.add.text(42, 26, 'ROOM: 1-1 Stone Hall', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffd166',
            backgroundColor: '#0c1220dd',
            padding: { x: 10, y: 4 }
        }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(20);

        this.miniCells = [];
        this.add.rectangle(716, 108, 92, 70, 0x0c1220, 0.88)
            .setStrokeStyle(2, 0x64748b).setScrollFactor(0).setDepth(19);
        this.add.text(716, 82, '2x2 MAP', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#94a3b8'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        for (let ry = 0; ry < 2; ry++)
        {
            for (let rx = 0; rx < 2; rx++)
            {
                const cell = this.add.rectangle(698 + rx * 36, 104 + ry * 24, 30, 18, 0x263248)
                    .setStrokeStyle(1.5, 0x94a3b8)
                    .setScrollFactor(0)
                    .setDepth(20)
                    .setInteractive({ useHandCursor: true });

                cell.on('pointerdown', () =>
                {
                    this.manual = true;
                    this.flipToRoom(rx, ry, rx * this.roomW + 400, ry * this.roomH + 300);
                });

                this.miniCells.push({ rx, ry, rect: cell });
            }
        }

        this.miniDot = this.add.circle(698, 104, 4, 0xffd166).setScrollFactor(0).setDepth(21);
        this.updateMinimap();

        this.add.text(400, 572, 'Arrows / WASD to walk off a doorway edge  |  Click 2x2 map to jump rooms', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        //  Auto-demo route loops cleanly across all 4 doorways
        this.demoWaypoints = [
            { x: 785, y: 300 },
            { x: 1200, y: 552 },
            { x: 815, y: 900 },
            { x: 400, y: 648 }
        ];
    }

    buildRoom (rx, ry, info)
    {
        const ox = rx * this.roomW;
        const oy = ry * this.roomH;
        this.add.image(ox + 400, oy + 300, 'bg').setTint(info.tint);
        const g = this.add.graphics().setDepth(2);

        //  Room walls with open doorway gaps
        g.lineStyle(14, 0x334155, 1);
        g.strokeRect(ox + 34, oy + 62, 732, 476);
        g.lineStyle(3, 0xcbd5e1, 0.95);
        g.strokeRect(ox + 40, oy + 68, 720, 464);

        const drawDoor = (x, y, w, h, arrow, ax, ay) =>
        {
            g.fillStyle(0x0b1222, 1);
            g.fillRect(x, y, w, h);
            g.lineStyle(2.5, 0x38bdf8, 1);
            g.strokeRect(x, y, w, h);
            this.add.text(ax, ay, arrow, {
                fontFamily: 'Arial',
                fontSize: '24px',
                fontStyle: 'bold',
                color: '#7dd3fc'
            }).setOrigin(0.5).setDepth(3);
        };

        if (info.doors.e) drawDoor(ox + 750, oy + 244, 24, 112, '→', ox + 732, oy + 300);
        if (info.doors.w) drawDoor(ox + 26, oy + 244, 24, 112, '←', ox + 68, oy + 300);
        if (info.doors.s) drawDoor(ox + 344, oy + 522, 112, 24, '↓', ox + 400, oy + 504);
        if (info.doors.n) drawDoor(ox + 344, oy + 54, 112, 24, '↑', ox + 400, oy + 90);

        //  Distinct props per room so each screen is immediately recognizable
        if (rx === 0 && ry === 0)
        {
            this.add.image(ox + 210, oy + 190, 'crate').setScale(1.4);
            this.add.image(ox + 255, oy + 190, 'crate').setScale(1.4);
            this.add.image(ox + 530, oy + 405, 'crate').setScale(1.4);
            this.add.image(ox + 390, oy + 225, 'diamond').setScale(1.45);
        }
        else if (rx === 1 && ry === 0)
        {
            const s1 = this.add.image(ox + 310, oy + 220, 'slime').setScale(1.1);
            const s2 = this.add.image(ox + 540, oy + 380, 'slime').setScale(1.1);
            this.add.image(ox + 420, oy + 295, 'spike').setScale(0.45);
            this.enemies.push({ sprite: s1, baseX: ox + 310, amp: 85, spd: 2.2 });
            this.enemies.push({ sprite: s2, baseX: ox + 540, amp: 70, spd: 2.8 });
        }
        else if (rx === 0 && ry === 1)
        {
            this.add.image(ox + 260, oy + 250, 'star').setScale(0.6);
            this.add.image(ox + 520, oy + 250, 'star').setScale(0.6);
            this.add.image(ox + 390, oy + 390, 'diamond').setScale(1.6);
            this.add.image(ox + 180, oy + 410, 'crate').setScale(1.3);
        }
        else
        {
            const gh1 = this.add.image(ox + 300, oy + 240, 'ghost').setScale(0.55);
            const gh2 = this.add.image(ox + 520, oy + 370, 'ghost').setScale(0.55);
            this.add.image(ox + 400, oy + 300, 'star').setScale(0.75);
            this.enemies.push({ sprite: gh1, baseX: ox + 300, amp: 60, spd: 2.0 });
            this.enemies.push({ sprite: gh2, baseX: ox + 520, amp: 60, spd: 2.5 });
        }
    }

    flipToRoom (nx, ny, px, py)
    {
        if (this.flipping) return;
        this.flipping = true;
        this.roomX = nx;
        this.roomY = ny;
        this.player.setPosition(px, py);
        this.roomBadge.setText(`ROOM: ${this.rooms[ny][nx].name}`);
        this.updateMinimap();

        this.cameras.main.pan(
            nx * this.roomW + 400,
            ny * this.roomH + 300,
            240,
            'Cubic.Out',
            true,
            (cam, progress) =>
            {
                if (progress === 1) this.flipping = false;
            }
        );
    }

    updateMinimap ()
    {
        for (const c of this.miniCells)
        {
            const active = c.rx === this.roomX && c.ry === this.roomY;
            c.rect.setFillStyle(active ? 0x1d4ed8 : 0x1e293b);
            c.rect.setStrokeStyle(active ? 2 : 1.5, active ? 0xffd166 : 0x64748b);
        }
        this.miniDot.setPosition(698 + this.roomX * 36, 104 + this.roomY * 24);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;

        for (const e of this.enemies)
        {
            e.sprite.x = e.baseX + Math.sin(t * e.spd) * e.amp;
        }

        if (this.flipping)
        {
            this.player.anims.play('dude-turn', true);
            return;
        }

        let vx = 0;
        let vy = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) vx = 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) vy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) vy = 1;

        if (vx !== 0 || vy !== 0)
        {
            this.manual = true;
            if (vx !== 0 && vy !== 0)
            {
                const inv = 1 / Math.SQRT2;
                vx *= inv;
                vy *= inv;
            }
        }
        else if (!this.manual)
        {
            const wp = this.demoWaypoints[this.demoStep];
            const ang = Phaser.Math.Angle.Between(this.player.x, this.player.y, wp.x, wp.y);
            vx = Math.cos(ang);
            vy = Math.sin(ang);
        }

        if (vx < -0.1)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (vx > 0.1)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }

        const speed = 250;
        this.player.x += vx * speed * dt;
        this.player.y += vy * speed * dt;

        const ox = this.roomX * this.roomW;
        const oy = this.roomY * this.roomH;
        const doors = this.rooms[this.roomY][this.roomX].doors;
        const inDoorY = Math.abs((this.player.y - oy) - 300) < 52;
        const inDoorX = Math.abs((this.player.x - ox) - 400) < 52;

        if (doors.e && inDoorY && this.player.x > ox + 754)
        {
            if (!this.manual) this.demoStep = 1;
            this.flipToRoom(this.roomX + 1, this.roomY, (this.roomX + 1) * this.roomW + 66, oy + 300);
        }
        else if (doors.w && inDoorY && this.player.x < ox + 46)
        {
            if (!this.manual) this.demoStep = 3;
            this.flipToRoom(this.roomX - 1, this.roomY, (this.roomX - 1) * this.roomW + 734, oy + 300);
        }
        else if (doors.s && inDoorX && this.player.y > oy + 528)
        {
            if (!this.manual) this.demoStep = 2;
            this.flipToRoom(this.roomX, this.roomY + 1, ox + 400, (this.roomY + 1) * this.roomH + 92);
        }
        else if (doors.n && inDoorX && this.player.y < oy + 72)
        {
            if (!this.manual) this.demoStep = 0;
            this.flipToRoom(this.roomX, this.roomY - 1, ox + 400, (this.roomY - 1) * this.roomH + 506);
        }
        else
        {
            this.player.x = Phaser.Math.Clamp(this.player.x, ox + 58, ox + 742);
            this.player.y = Phaser.Math.Clamp(this.player.y, oy + 86, oy + 514);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1320',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
