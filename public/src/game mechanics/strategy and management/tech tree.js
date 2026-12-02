class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.grid(400, 300, 800, 600, 40, 40, 0x0f172a, 0.3, 0x38bdf8, 0.08);
        this.add.rectangle(400, 562, 800, 76, 0x0f172a, 0.9);

        this.add.text(400, 26, 'Tech Tree', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Tier column headers
        [ 'TIER I', 'TIER II', 'TIER III', 'TIER IV' ].forEach((label, i) =>
        {
            this.add.text(104 + i * 196, 68, label, {
                font: 'bold 13px Arial',
                fill: '#64748b'
            }).setOrigin(0.5);
        });

        this.edgeGfx = this.add.graphics();
        this.pulseDot = this.add.circle(-50, -50, 5, 0x38bdf8).setDepth(5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 500,
            speed: { min: 50, max: 140 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.techDefs = [
            { id: 0, name: 'Ironwork', icon: 'Match3_Icon_24', x: 104, y: 295, req: [], bonus: '+10% Build' },
            { id: 1, name: 'Metallurgy', icon: 'Match3_Icon_19', x: 300, y: 195, req: [ 0 ], bonus: '+20% Armor' },
            { id: 2, name: 'Alchemy', icon: 'Match3_Icon_18', x: 300, y: 395, req: [ 0 ], bonus: '+20% Mana' },
            { id: 3, name: 'Siegecraft', icon: 'Match3_Icon_17', x: 496, y: 145, req: [ 1 ], bonus: 'Catapults' },
            { id: 4, name: 'Arcane Steel', icon: 'Match3_Icon_20', x: 496, y: 280, req: [ 1 ], bonus: 'Runeblades' },
            { id: 5, name: 'Elixirs', icon: 'Match3_Icon_30', x: 496, y: 415, req: [ 2 ], bonus: 'Auto-Heal' },
            { id: 6, name: 'Citadel Core', icon: 'Match3_Icon_21', x: 692, y: 280, req: [ 3, 4, 5 ], anyReq: true, bonus: 'Victory Tech' }
        ];

        this.nodes = this.techDefs.map((def) =>
        {
            const box = this.add.rectangle(def.x, def.y, 152, 84, 0x1e293b, 0.96)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true })
                .setDepth(6);

            const icon = this.add.image(def.x - 50, def.y - 6, 'match3', def.icon)
                .setDisplaySize(30, 30)
                .setDepth(7);

            const title = this.add.text(def.x + 18, def.y - 16, def.name, {
                font: 'bold 12px Arial',
                fill: '#f8fafc'
            }).setOrigin(0.5).setDepth(7);

            const bonus = this.add.text(def.x + 18, def.y + 4, def.bonus, {
                font: '11px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5).setDepth(7);

            const barBg = this.add.rectangle(def.x, def.y + 28, 128, 10, 0x0f172a).setDepth(7);
            const barFill = this.add.rectangle(def.x - 63, def.y + 28, 0, 6, 0x38bdf8).setOrigin(0, 0.5).setDepth(8);

            const node = { ...def, box, icon, title, bonus, barBg, barFill, done: false };
            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.tryResearch(node);
            });
            return node;
        });

        this.statusText = this.add.text(400, 514, '', {
            font: 'bold 15px Arial',
            fill: '#7dd3fc'
        }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(716, 68, 112, 30, 0x334155)
            .setStrokeStyle(1.5, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(716, 68, 'RESET TREE', { font: 'bold 12px Arial', fill: '#f8fafc' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetTree(false);
        });

        this.add.text(400, 574, 'Click any unlocked glowing node to choose your research branch  |  Click RESET TREE to try another path', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.resetTree(true);
    }

    resetTree (preSeed)
    {
        this.nodes.forEach((n) => { n.done = false; });
        this.activeNode = null;
        this.progress = 0;

        if (preSeed)
        {
            this.nodes[0].done = true;
            this.nodes[1].done = true;
            this.activeNode = this.nodes[4];
            this.progress = 0.55;
        }
        else
        {
            this.nodes[0].done = true;
        }

        this.refreshTree();
    }

    isUnlocked (node)
    {
        if (node.done)
        {
            return false;
        }
        if (node.req.length === 0)
        {
            return true;
        }
        if (node.anyReq)
        {
            return node.req.some((id) => this.nodes[id].done);
        }
        return node.req.every((id) => this.nodes[id].done);
    }

    tryResearch (node)
    {
        if (node.done || !this.isUnlocked(node))
        {
            return;
        }

        this.activeNode = node;
        this.progress = 0;
        this.refreshTree();
    }

    refreshTree ()
    {
        this.edgeGfx.clear();

        //  Draw directed dependency links
        this.nodes.forEach((node) =>
        {
            node.req.forEach((pid) =>
            {
                const p = this.nodes[pid];
                const lit = p.done && (node.done || node === this.activeNode);
                const avail = p.done && this.isUnlocked(node);
                const color = node.done && p.done ? 0xfacc15 : lit ? 0x38bdf8 : avail ? 0x64748b : 0x334155;
                this.edgeGfx.lineStyle(lit ? 3.5 : 2, color, lit ? 1 : 0.7);
                this.edgeGfx.lineBetween(p.x + 76, p.y, node.x - 76, node.y);
            });
        });

        this.nodes.forEach((n) =>
        {
            const unlocked = this.isUnlocked(n);
            const isActive = n === this.activeNode;

            if (n.done)
            {
                n.box.setFillStyle(0x1e3a2f, 0.98).setStrokeStyle(2.5, 0xfacc15);
                n.barFill.setFillStyle(0xfacc15);
                n.barFill.width = 126;
                n.icon.setAlpha(1);
                n.title.setColor('#fef08a');
            }
            else if (isActive)
            {
                n.box.setFillStyle(0x0c4a6e, 0.98).setStrokeStyle(3, 0x38bdf8);
                n.barFill.setFillStyle(0x38bdf8);
                n.barFill.width = this.progress * 126;
                n.icon.setAlpha(1);
                n.title.setColor('#7dd3fc');
            }
            else if (unlocked)
            {
                n.box.setFillStyle(0x1e293b, 0.96).setStrokeStyle(2, 0x94a3b8);
                n.barFill.width = 0;
                n.icon.setAlpha(0.95);
                n.title.setColor('#ffffff');
            }
            else
            {
                n.box.setFillStyle(0x0f172a, 0.85).setStrokeStyle(1.5, 0x334155);
                n.barFill.width = 0;
                n.icon.setAlpha(0.35);
                n.title.setColor('#64748b');
            }
        });

        const researched = this.nodes.filter((n) => n.done).length;
        if (this.activeNode)
        {
            this.statusText.setText(`RESEARCHING: ${this.activeNode.name.toUpperCase()} (${Math.round(this.progress * 100)}%)  •  UNLOCKED: ${researched}/${this.nodes.length}`);
        }
        else
        {
            this.statusText.setText(`SELECT NEXT TECHNOLOGY TO RESEARCH  •  UNLOCKED: ${researched}/${this.nodes.length}`);
        }
    }

    update (time, delta)
    {
        if (this.activeNode)
        {
            this.progress += (delta / 1000) * 0.45;
            this.activeNode.barFill.width = Math.min(1, this.progress) * 126;

            //  Animate research pulse traveling from parent node
            const pid = this.activeNode.req.find((id) => this.nodes[id].done);
            if (pid !== undefined)
            {
                const p = this.nodes[pid];
                const u = (time * 0.0014) % 1;
                this.pulseDot.setPosition(
                    Phaser.Math.Linear(p.x + 76, this.activeNode.x - 76, u),
                    Phaser.Math.Linear(p.y, this.activeNode.y, u)
                );
            }

            if (this.progress >= 1)
            {
                const doneNode = this.activeNode;
                doneNode.done = true;
                this.activeNode = null;
                this.progress = 0;
                this.pulseDot.setPosition(-50, -50);
                this.sparks.explode(18, doneNode.x, doneNode.y);

                if (this.autoDemo)
                {
                    const next = this.nodes.find((n) => this.isUnlocked(n));
                    if (next)
                    {
                        this.activeNode = next;
                    }
                    else
                    {
                        this.time.delayedCall(1200, () => { if (this.autoDemo) this.resetTree(true); });
                    }
                }
                this.refreshTree();
            }
            else
            {
                const researched = this.nodes.filter((n) => n.done).length;
                this.statusText.setText(`RESEARCHING: ${this.activeNode.name.toUpperCase()} (${Math.round(this.progress * 100)}%)  •  UNLOCKED: ${researched}/${this.nodes.length}`);
            }
        }
        else
        {
            this.pulseDot.setPosition(-50, -50);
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
