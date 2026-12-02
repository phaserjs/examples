class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('ghost', 'assets/sprites/ghost.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x28324a);

        //  3x2 interconnected Metroidvania / Dark Souls looping dungeon map
        this.rooms = [
            { id: 'A', name: 'Sanctuary', x: 165, y: 205, color: 0x3b82f6, icon: 'star', scale: 0.42 },
            { id: 'B', name: 'Aqueduct', x: 400, y: 205, color: 0x10b981, icon: 'slime', scale: 0.8 },
            { id: 'C', name: 'Clocktower', x: 635, y: 205, color: 0x8b5cf6, icon: 'diamond', scale: 1.25 },
            { id: 'D', name: 'Deep Vault', x: 635, y: 405, color: 0xf59e0b, icon: 'crate', scale: 1.15 },
            { id: 'E', name: 'Catacombs', x: 400, y: 405, color: 0xec4899, icon: 'ghost', scale: 0.48 },
            { id: 'F', name: 'Underpass', x: 165, y: 405, color: 0x14b8a6, icon: 'gem', scale: 0.55 }
        ];

        this.shortcutOpen = false;
        this.currentRoom = 4;
        this.moving = false;
        this.manual = false;

        this.mapGfx = this.add.graphics();
        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 40, max: 140 },
            scale: { start: 0.45, end: 0 },
            lifespan: 550,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Draw interactive chambers
        for (let i = 0; i < this.rooms.length; i++)
        {
            const r = this.rooms[i];
            r.box = this.add.rectangle(r.x, r.y, 178, 114, 0x111827, 0.92)
                .setStrokeStyle(3, r.color)
                .setDepth(2)
                .setInteractive({ useHandCursor: true });

            this.add.image(r.x + 54, r.y - 6, r.icon).setScale(r.scale).setDepth(3);
            this.add.text(r.x - 74, r.y - 44, `${r.id}: ${r.name}`, {
                fontFamily: 'Arial',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#f8fafc'
            }).setDepth(4);

            r.box.on('pointerdown', () =>
            {
                this.manual = true;
                this.tryMoveTo(i);
            });
        }

        //  Shortcut gate label between F (Underpass) and A (Sanctuary)
        this.gateLabel = this.add.text(255, 305, '🔒 LOCKED GATE', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#f87171',
            backgroundColor: '#0c1220ee',
            padding: { x: 8, y: 4 }
        }).setOrigin(0, 0.5).setDepth(12);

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

        this.player = this.add.sprite(this.rooms[4].x - 24, this.rooms[4].y + 12, 'player', 4)
            .setScale(1.1).setDepth(10);

        //  Header, HUD & Footer
        this.add.text(400, 26, 'Interconnected World', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0c1220',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.statusText = this.add.text(400, 62, 'Long loop A → B → C → D → E → F folds back to A via a one-way shortcut!', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7dd3fc',
            backgroundColor: '#0c1220dd',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        this.add.text(400, 572, 'Click any adjacent chamber to travel  |  Reach F (Underpass) or press Space to toggle Shortcut Gate', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.setShortcut(!this.shortcutOpen);
        });

        this.drawCorridors();

        //  Auto-demo: reach Room F quickly (~320ms) so the green shortcut unlocks & player ascends by ~700ms!
        this.demoRoute = [ 5, 0, 1, 2, 3, 4 ];
        this.demoIdx = 0;
        this.moveToRoom(5, 320);
    }

    drawCorridors ()
    {
        const g = this.mapGfx;
        g.clear();

        //  Permanent looping passages A-B-C-D-E-F
        const pairs = [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ], [ 3, 4 ], [ 4, 5 ] ];
        for (const [ i, j ] of pairs)
        {
            const a = this.rooms[i];
            const b = this.rooms[j];
            g.lineStyle(24, 0x1e293b, 1);
            g.lineBetween(a.x, a.y, b.x, b.y);
            g.lineStyle(3, 0x64748b, 0.85);
            g.lineBetween(a.x, a.y, b.x, b.y);
        }

        //  One-way Shortcut passage directly linking F (bottom-left) <-> A (top-left)
        const a = this.rooms[0];
        const f = this.rooms[5];
        g.lineStyle(26, 0x0f172a, 1);
        g.lineBetween(a.x, a.y + 57, f.x, f.y - 57);
        g.lineStyle(6, this.shortcutOpen ? 0x4ade80 : 0xef4444, 1);
        g.lineBetween(a.x, a.y + 57, f.x, f.y - 57);

        if (!this.shortcutOpen)
        {
            //  Red barred gate across the shortcut
            g.lineStyle(4, 0xf87171, 1);
            g.lineBetween(a.x - 24, 305, a.x + 24, 305);
        }

        //  Highlight active room
        for (let i = 0; i < this.rooms.length; i++)
        {
            const r = this.rooms[i];
            r.box.setStrokeStyle(i === this.currentRoom ? 4.5 : 2.5, i === this.currentRoom ? 0xffd166 : r.color);
        }
    }

    setShortcut (open)
    {
        this.shortcutOpen = open;
        this.gateLabel.setText(open ? '★ SHORTCUT OPEN! ↑' : '🔒 LOCKED GATE')
            .setColor(open ? '#4ade80' : '#f87171');
        if (open)
        {
            this.sparkles.explode(22, 165, 305);
            this.statusText.setText('SHORTCUT UNLOCKED! Room F now links directly back to Sanctuary A!').setColor('#4ade80');
        }
        else
        {
            this.statusText.setText('Shortcut locked — take the long route A → B → C → D → E → F!').setColor('#fca5a5');
        }
        this.drawCorridors();
    }

    isAdjacent (from, to)
    {
        if (Math.abs(from - to) === 1) return true;
        if (this.shortcutOpen && ((from === 5 && to === 0) || (from === 0 && to === 5))) return true;
        return false;
    }

    tryMoveTo (target)
    {
        if (this.moving || target === this.currentRoom) return;
        if (!this.isAdjacent(this.currentRoom, target))
        {
            this.statusText.setText(target === 0 || target === 5
                ? 'Gate locked! Reach Room F from the far side to open the shortcut.'
                : 'Click an adjacent connected chamber!').setColor('#fca5a5');
            return;
        }
        this.moveToRoom(target, 650);
    }

    moveToRoom (target, duration)
    {
        this.moving = true;
        const dest = this.rooms[target];
        const destX = dest.x - 24;
        const dx = destX - this.player.x;

        if (dx < -4)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (dx > 4)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }

        this.tweens.add({
            targets: this.player,
            x: destX,
            y: dest.y + 12,
            duration,
            ease: 'Sine.InOut',
            onComplete: () =>
            {
                this.currentRoom = target;
                this.moving = false;
                this.player.anims.play('dude-turn', true);
                if (target === 5 && !this.shortcutOpen)
                {
                    this.setShortcut(true);
                }
                else
                {
                    this.drawCorridors();
                }

                if (!this.manual)
                {
                    this.time.delayedCall(450, () =>
                    {
                        if (!this.manual)
                        {
                            this.demoIdx = (this.demoIdx + 1) % this.demoRoute.length;
                            const next = this.demoRoute[this.demoIdx];
                            if (next === 1) this.statusText.setText('Shortcut skipped 4 rooms! Exploring loop again...').setColor('#7dd3fc');
                            this.moveToRoom(next, 720);
                        }
                    });
                }
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121826',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
