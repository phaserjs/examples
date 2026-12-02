class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Quest Log / Journal', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Left: Live Adventure World Map
        this.add.rectangle(224, 300, 384, 444, 0x0f1f1c, 0.88).setStrokeStyle(2, 0x38bdf8, 0.8);
        this.add.text(224, 96, 'ADVENTURE MAP  (Click a target to travel)', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7dd3fc'
        }).setOrigin(0.5);

        //  Winding road connecting the 4 quest locations
        const mapGfx = this.add.graphics();
        mapGfx.lineStyle(6, 0x475569, 0.7);
        mapGfx.lineBetween(120, 196, 322, 196);
        mapGfx.lineBetween(322, 196, 126, 408);
        mapGfx.lineBetween(126, 408, 322, 408);

        //  Right: RPG Quest Journal Panel
        this.add.rectangle(606, 300, 332, 444, 0x1c1714, 0.94).setStrokeStyle(3, 0xd4af37);
        this.add.text(606, 102, 'QUEST JOURNAL', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        this.progressLabel = this.add.text(606, 128, '0 / 4 OBJECTIVES COMPLETE', {
            fontFamily: 'monospace', fontSize: '12px', color: '#cbd5e1'
        }).setOrigin(0.5);

        this.add.rectangle(606, 148, 286, 12, 0x0b0f19).setStrokeStyle(1, 0x78716c);
        this.progressFill = this.add.rectangle(465, 148, 8, 8, 0x4ade80).setOrigin(0, 0.5);

        this.quests = [
            {
                title: 'Find the Relic Key',
                hint: 'Search the northern stone shrine for the gleaming key.',
                x: 120, y: 196, key: 'diamond', frame: null, scale: 1.25, done: false
            },
            {
                title: 'Talk to the King',
                hint: 'Report to the Mage-King at the northeast keep.',
                x: 322, y: 196, key: 'monsters', frame: 'hero-mage', scale: 0.44, done: false
            },
            {
                title: 'Open the Old Gate',
                hint: 'Unlock the sealed gatehouse in the southwest woods.',
                x: 126, y: 408, key: 'crate', frame: null, scale: 0.92, done: false
            },
            {
                title: 'Slay the Magma Boss',
                hint: 'Defeat the Magma Golem guarding the southeast crater.',
                x: 322, y: 408, key: 'monsters', frame: 'magmagolem', scale: 0.46, done: false
            }
        ];

        //  Waypoint pulse marker on map
        this.waypointRing = this.add.circle(120, 196, 36, 0xfacc15, 0.16)
            .setStrokeStyle(3, 0xfacc15, 0.95).setDepth(4);
        this.tweens.add({ targets: this.waypointRing, scale: 1.18, alpha: 0.4, duration: 680, yoyo: true, repeat: -1 });

        this.waypointArrow = this.add.text(120, 146, '▼', {
            fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: '#facc15', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);

        //  Build map landmarks & journal rows
        this.strikeGfx = this.add.graphics().setDepth(14);
        this.rows = [];

        this.quests.forEach((q, i) =>
        {
            const spr = q.frame
                ? this.add.image(q.x, q.y, q.key, q.frame).setScale(q.scale)
                : this.add.image(q.x, q.y, q.key).setScale(q.scale);
            spr.setDepth(6).setInteractive({ useHandCursor: true });

            const mapTag = this.add.text(q.x, q.y + 44, `${i + 1}. ${q.title.split(' ').slice(-1)[0]}`, {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold',
                color: '#e2e8f0', backgroundColor: '#090d16', padding: { x: 4, y: 2 }
            }).setOrigin(0.5).setDepth(8);

            spr.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.completeQuest(i);
            });

            q.sprite = spr;
            q.mapTag = mapTag;

            //  Journal row
            const ry = 194 + i * 52;
            const rowBg = this.add.rectangle(606, ry, 294, 42, 0x292524, 0.9)
                .setStrokeStyle(1.5, 0x57534e).setInteractive({ useHandCursor: true });
            const chkBox = this.add.rectangle(480, ry, 22, 22, 0x0f172a).setStrokeStyle(2, 0xd4af37);
            const chkMark = this.add.text(480, ry, '✓', {
                fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#4ade80'
            }).setOrigin(0.5).setVisible(false);
            const titleText = this.add.text(502, ry, q.title, {
                fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#f8fafc'
            }).setOrigin(0, 0.5);

            rowBg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                if (!q.done)
                {
                    this.trackQuest(i);
                }
            });

            this.rows.push({ ry, rowBg, chkBox, chkMark, titleText });
        });

        //  Active Hint parchment box at bottom of journal
        this.add.rectangle(606, 426, 294, 72, 0x271e15, 0.95).setStrokeStyle(1.5, 0xfacc15, 0.8);
        this.add.text(470, 400, 'TRACKED HINT:', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#facc15'
        });
        this.hintText = this.add.text(470, 418, '', {
            fontFamily: 'Arial', fontSize: '13px', color: '#fef3c7', wordWrap: { width: 274 }
        });

        //  Journal action buttons
        const stepBtn = this.add.rectangle(536, 492, 146, 32, 0x16a34a)
            .setStrokeStyle(2, 0x86efac).setInteractive({ useHandCursor: true });
        this.add.text(536, 492, 'DO TRACKED', { fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
        stepBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            if (this.activeIdx >= 0)
            {
                this.completeQuest(this.activeIdx);
            }
        });

        const resetBtn = this.add.rectangle(682, 492, 126, 32, 0x334155)
            .setStrokeStyle(2, 0x94a3b8).setInteractive({ useHandCursor: true });
        this.add.text(682, 492, 'RESET LOG', { fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetJournal(false);
        });

        //  Hero traversing the map
        this.hero = this.add.image(120, 196, 'monsters', 'hero-warrior').setScale(0.42).setDepth(10);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ], lifespan: 440, speed: { min: 45, max: 130 },
            scale: { start: 0.35, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(15);

        this.add.text(400, 568, 'Click any quest in the Journal to track its waypoint & hint  |  Click map landmarks or DO TRACKED to complete objectives', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.activeIdx = 0;
        this.resetJournal(true);

        //  Auto-demo ticks off Quest 2 right around 550ms so thumbnail shows done + active + pending states
        this.time.delayedCall(520, () =>
        {
            if (this.autoDemo)
            {
                this.completeQuest(1);
            }
        });

        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.activeIdx >= 0)
                {
                    this.completeQuest(this.activeIdx);
                }
                else
                {
                    this.resetJournal(false);
                }
            }
        });
    }

    resetJournal (preSeed)
    {
        this.quests.forEach((q) =>
        {
            q.done = false;
            q.sprite.setAlpha(1);
        });
        this.hero.setPosition(120, 196);

        if (preSeed)
        {
            this.quests[0].done = true;
            this.quests[0].sprite.setAlpha(0.4);
            this.hero.setPosition(240, 196);
            this.trackQuest(1);
        }
        else
        {
            this.trackQuest(0);
        }
        this.refreshJournal();
    }

    trackQuest (idx)
    {
        this.activeIdx = idx;
        if (idx >= 0)
        {
            const q = this.quests[idx];
            this.waypointRing.setPosition(q.x, q.y).setVisible(true);
            this.waypointArrow.setPosition(q.x, q.y - 46).setVisible(true);
            this.hintText.setText(q.hint);
        }
        else
        {
            this.waypointRing.setVisible(false);
            this.waypointArrow.setVisible(false);
            this.hintText.setText('All quests complete! Your adventure journal is 100% cleared.');
        }
        this.refreshJournal();
    }

    completeQuest (idx)
    {
        const q = this.quests[idx];
        if (!q || q.done)
        {
            return;
        }
        q.done = true;
        q.sprite.setAlpha(0.38);

        this.tweens.add({
            targets: this.hero, x: q.x - 24, y: q.y + 8, duration: 360, ease: 'Cubic.easeOut',
            onComplete: () => this.sparks.explode(14, q.x, q.y)
        });

        const next = this.quests.findIndex((item) => !item.done);
        this.trackQuest(next);
    }

    refreshJournal ()
    {
        const doneCount = this.quests.filter((q) => q.done).length;
        this.progressLabel.setText(`${doneCount} / ${this.quests.length} OBJECTIVES COMPLETE`);
        this.progressFill.width = Math.max(4, (doneCount / this.quests.length) * 282);

        this.strikeGfx.clear();
        this.quests.forEach((q, i) =>
        {
            const row = this.rows[i];
            const active = i === this.activeIdx;
            row.chkMark.setVisible(q.done);
            row.rowBg.setFillStyle(active ? 0x3b2f1e : 0x292524, 0.95);
            row.rowBg.setStrokeStyle(active ? 2 : 1.5, q.done ? 0x4ade80 : (active ? 0xfacc15 : 0x57534e));
            row.titleText.setColor(q.done ? '#78716c' : (active ? '#fde047' : '#f8fafc'));

            if (q.done)
            {
                this.strikeGfx.lineStyle(2, 0x94a3b8, 0.9);
                this.strikeGfx.lineBetween(502, row.ry, 502 + row.titleText.width, row.ry);
            }
        });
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
