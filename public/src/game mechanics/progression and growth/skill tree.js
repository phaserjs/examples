class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x64748b);
        this.add.rectangle(400, 300, 800, 600, 0x0b1120, 0.72);

        this.add.text(400, 26, 'Skill Tree (Exclusive Branches)', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  7-node branching tree: choosing Fire or Frost locks out the opposing branch
        this.nodes = [
            { id: 0, name: 'Core Mastery', desc: 'Unlocks elemental specialization', x: 400, y: 120, parent: -1, branch: 'root', icon: 'Match3_Icon_24', color: 0xfacc15 },
            { id: 1, name: 'Fire Path', desc: 'Commits to Flame (+25% Burn). Locks Frost!', x: 230, y: 245, parent: 0, branch: 'fire', icon: 'Match3_Icon_17', color: 0xef4444 },
            { id: 2, name: 'Frost Path', desc: 'Commits to Ice (+25% Slow). Locks Fire!', x: 570, y: 245, parent: 0, branch: 'frost', icon: 'Match3_Icon_19', color: 0x38bdf8 },
            { id: 3, name: 'Meteor', desc: 'Summon fiery AoE impact', x: 140, y: 385, parent: 1, branch: 'fire', icon: 'Match3_Icon_21', color: 0xf97316 },
            { id: 4, name: 'Inferno', desc: 'Ignite nearby foes over time', x: 320, y: 385, parent: 1, branch: 'fire', icon: 'Match3_Icon_20', color: 0xef4444 },
            { id: 5, name: 'Blizzard', desc: 'Chilling hailstorm slows waves', x: 480, y: 385, parent: 2, branch: 'frost', icon: 'Match3_Icon_23', color: 0x38bdf8 },
            { id: 6, name: 'Glacier', desc: 'Shatter frozen armor for x2 DMG', x: 660, y: 385, parent: 2, branch: 'frost', icon: 'Match3_Icon_31', color: 0x60a5fa }
        ];

        this.edgeGfx = this.add.graphics();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Build clickable node sockets
        this.nodeViews = this.nodes.map((n) =>
        {
            const bg = this.add.circle(n.x, n.y, 34, 0x1e293b)
                .setStrokeStyle(3, 0x475569)
                .setInteractive({ useHandCursor: true });
            const icon = this.add.image(n.x, n.y, 'match3', n.icon).setDisplaySize(42, 42);
            const lockX = this.add.text(n.x, n.y, 'X', {
                font: 'bold 34px Arial',
                fill: '#ef4444',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5).setVisible(false);
            const label = this.add.text(n.x, n.y + 46, n.name, {
                font: 'bold 14px Arial',
                fill: '#e2e8f0',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);

            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.tryUnlock(n.id);
            });
            bg.on('pointerover', () => this.infoText.setText(`${n.name}: ${n.desc}`));

            return { bg, icon, lockX, label };
        });

        //  Bottom status bar + Reset Tree button
        this.add.rectangle(400, 494, 740, 68, 0x0f172a, 0.92).setStrokeStyle(2, 0x334155);
        this.pointsText = this.add.text(56, 480, '', { font: 'bold 17px Arial', fill: '#facc15' });
        this.infoText = this.add.text(56, 504, '', { font: '14px Arial', fill: '#cbd5e1' });

        const resetBtn = this.add.rectangle(682, 494, 132, 38, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(682, 494, 'RESET TREE', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetTree();
        });

        this.add.text(400, 568, 'Click glowing nodes to unlock a branch (opposing branch locks out)  |  Click RESET TREE to re-spec', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Start with Root + Frost Path active so exclusive branch locking is visible right away
        this.autoDemo = true;
        this.resetTree();
        this.tryUnlock(2, true);
        this.time.delayedCall(550, () =>
        {
            if (this.autoDemo)
            {
                this.tryUnlock(6, true);
            }
        });
    }

    resetTree ()
    {
        this.unlocked = new Set([ 0 ]);
        this.chosenBranch = null;
        this.skillPoints = 2;
        this.infoText.setText('Choose Fire Path or Frost Path — committing locks the other branch!');
        this.redraw();
    }

    isLocked (node)
    {
        return this.chosenBranch !== null && node.branch !== 'root' && node.branch !== this.chosenBranch;
    }

    canUnlock (node)
    {
        return this.skillPoints > 0 &&
            !this.unlocked.has(node.id) &&
            !this.isLocked(node) &&
            this.unlocked.has(node.parent);
    }

    tryUnlock (id, silent = false)
    {
        const node = this.nodes[id];
        if (!this.canUnlock(node))
        {
            return;
        }

        this.unlocked.add(id);
        this.skillPoints--;
        if (node.branch !== 'root')
        {
            this.chosenBranch = node.branch;
        }

        if (!silent)
        {
            this.sparks.explode(22, node.x, node.y);
        }
        else
        {
            this.sparks.explode(16, node.x, node.y);
        }

        const lockedName = this.chosenBranch === 'frost' ? 'Fire' : 'Frost';
        this.infoText.setText(`Unlocked ${node.name}!  (${lockedName} branch is now locked out)`);
        this.redraw();
    }

    redraw ()
    {
        this.edgeGfx.clear();

        for (const n of this.nodes)
        {
            if (n.parent < 0)
            {
                continue;
            }
            const p = this.nodes[n.parent];
            const active = this.unlocked.has(n.id);
            const locked = this.isLocked(n);
            const lineCol = active ? n.color : (locked ? 0x334155 : 0x64748b);
            this.edgeGfx.lineStyle(active ? 5 : 3, lineCol, locked ? 0.45 : 0.95);
            this.edgeGfx.lineBetween(p.x, p.y, n.x, n.y);
        }

        this.nodes.forEach((n, i) =>
        {
            const v = this.nodeViews[i];
            const active = this.unlocked.has(n.id);
            const locked = this.isLocked(n);
            const avail = this.canUnlock(n);

            v.bg.setFillStyle(active ? n.color : (avail ? 0x1e3a5f : 0x0f172a), active ? 0.35 : 0.95);
            v.bg.setStrokeStyle(active ? 4 : 3, active ? n.color : (avail ? 0xfacc15 : 0x334155));
            v.icon.setAlpha(locked ? 0.22 : (active ? 1 : 0.78));
            v.lockX.setVisible(locked);
            v.label.setColor(active ? '#ffffff' : (locked ? '#64748b' : '#cbd5e1'));
        });

        this.pointsText.setText(`SKILL POINTS: ${this.skillPoints}     BRANCH: ${(this.chosenBranch || 'UNDECIDED').toUpperCase()}`);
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
