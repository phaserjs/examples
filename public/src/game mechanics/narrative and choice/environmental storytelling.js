class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('apple', 'assets/sprites/apple.png');
        this.load.image('candle', 'assets/sprites/skullcandle.png');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Abandoned manor room interior
        this.add.image(400, 300, 'bg').setTint(0x475569);
        this.add.rectangle(400, 250, 760, 290, 0x1e1b26, 0.78).setStrokeStyle(3, 0x475569);
        this.add.rectangle(400, 398, 760, 48, 0x3b2f2a).setStrokeStyle(2, 0x78716c);

        this.add.text(400, 26, 'Environmental Storytelling', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.countText = this.add.text(400, 62, 'ROOM DETAILS OBSERVED: 1 / 4  (NO CUTSCENES — JUST THE ROOM)', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Prop 1: Toppled supply crate & spilled food
        this.add.image(132, 358, 'crate').setScale(0.84).setAngle(-26);
        this.add.image(176, 378, 'apple').setScale(0.52).setAngle(42);

        //  Prop 2: Melted candle & crimson drag marks on the floorboards
        this.add.image(314, 344, 'candle').setScale(0.68).setAngle(14);
        this.add.image(318, 316, 'flares', 'yellow').setScale(0.5).setBlendMode('ADD').setAlpha(0.65);
        const stainGfx = this.add.graphics();
        stainGfx.fillStyle(0x991b1b, 0.9);
        stainGfx.fillEllipse(346, 386, 44, 14);
        stainGfx.fillEllipse(384, 390, 26, 10);
        stainGfx.fillEllipse(416, 386, 18, 8);

        //  Prop 3: Slashed noble portrait hanging crooked on the wall
        this.add.rectangle(494, 194, 114, 128, 0x292524).setStrokeStyle(4, 0xd4af37).setAngle(6);
        this.add.image(494, 196, 'monsters', 'hero-mage').setScale(0.62).setAngle(6).setTint(0xd6d3d1);
        const slashGfx = this.add.graphics();
        slashGfx.lineStyle(5, 0xef4444, 0.95);
        slashGfx.lineBetween(452, 156, 536, 232);
        slashGfx.lineBetween(534, 154, 456, 236);

        //  Prop 4: Broken barricade & dropped royal ring
        this.add.image(664, 348, 'block').setScale(0.74).setAngle(18).setTint(0x94a3b8);
        this.add.image(622, 378, 'diamond').setScale(0.9);

        //  Interactive clue zones
        this.clues = [
            { x: 146, title: 'TOPPLED SUPPLIES', note: '"Rations knocked over in a hurry — whoever lived here fled without packing."', seen: false },
            { x: 344, title: 'CRIMSON TRAIL & WAX', note: '"Still-warm wax and drag marks lead straight across the floorboards toward the east wall."', seen: false },
            { x: 494, title: 'SLASHED PORTRAIT', note: '"Deep claw gashes cross out the Baron\'s face — this wasn\'t a burglary, it was revenge."', seen: false },
            { x: 646, title: 'BREACHED WALL & RING', note: '"The barricade shattered from the outside... and the Baron\'s signet gem lies in the rubble."', seen: false }
        ];

        this.spotRing = this.add.circle(494, 368, 42, 0xfde047, 0.14).setStrokeStyle(2.5, 0xfde047, 0.85);
        this.tweens.add({ targets: this.spotRing, scale: 1.15, alpha: 0.45, duration: 640, yoyo: true, repeat: -1 });

        this.clues.forEach((c, idx) =>
        {
            const hit = this.add.rectangle(c.x, 310, 126, 176, 0xffffff, 0).setInteractive({ useHandCursor: true });
            const tag = this.add.text(c.x, 412, c.title, {
                fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold', color: '#94a3b8'
            }).setOrigin(0.5);
            c.tag = tag;
            hit.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.walkTo(c.x, idx);
            });
        });

        //  Explorer walking through the room with floating "?" discovery prompt
        this.explorer = this.add.image(332, 354, 'monsters', 'scout').setScale(0.68).setDepth(8);
        this.promptMark = this.add.text(332, 286, '?', {
            fontFamily: 'Arial', fontSize: '26px', fontStyle: 'bold',
            color: '#fde047', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5).setDepth(10);

        //  Bottom Narrative Deduction Card
        this.add.rectangle(400, 488, 744, 88, 0x0f172a, 0.96).setStrokeStyle(2, 0xfacc15, 0.85);
        this.clueTitle = this.add.text(400, 464, '', {
            fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);
        this.clueBody = this.add.text(400, 498, '', {
            fontFamily: 'Arial', fontSize: '15px', color: '#f8fafc', align: 'center', wordWrap: { width: 700 }
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Use Left/Right arrows or click any room prop to investigate — piece the story together from the environment', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.autoDemo = true;
        this.activeClue = -1;
        this.inspectClue(1);

        //  Auto-demo walks past the crimson trail toward the slashed portrait
        this.time.delayedCall(260, () => this.autoDemo && this.walkTo(494, 2));
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const next = (this.activeClue + 1) % this.clues.length;
                this.walkTo(this.clues[next].x, next);
            }
        });
    }

    walkTo (targetX, idx)
    {
        this.tweens.killTweensOf(this.explorer);
        this.explorer.setFlipX(targetX < this.explorer.x);
        this.tweens.add({
            targets: this.explorer,
            x: targetX,
            duration: 520,
            ease: 'Sine.easeInOut',
            onComplete: () => this.inspectClue(idx)
        });
    }

    inspectClue (idx)
    {
        this.activeClue = idx;
        const c = this.clues[idx];
        c.seen = true;
        c.tag.setColor('#fde047');
        this.spotRing.setPosition(c.x, idx === 2 ? 196 : 360);
        this.clueTitle.setText(`OBSERVATION: ${c.title}`);
        this.clueBody.setText(c.note);
        const found = this.clues.filter((item) => item.seen).length;
        this.countText.setText(`ROOM DETAILS OBSERVED: ${found} / ${this.clues.length}  (NO CUTSCENES — JUST THE ROOM)`);
    }

    update (time, delta)
    {
        const move = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
        if (move !== 0)
        {
            this.autoDemo = false;
            this.tweens.killTweensOf(this.explorer);
            this.explorer.x = Phaser.Math.Clamp(this.explorer.x + move * 220 * (delta / 1000), 82, 718);
            this.explorer.setFlipX(move < 0);
        }

        //  Detect closest story prop and display "?" above explorer
        let nearIdx = -1;
        this.clues.forEach((c, i) =>
        {
            if (Math.abs(this.explorer.x - c.x) < 62)
            {
                nearIdx = i;
            }
        });

        this.promptMark.setVisible(nearIdx >= 0);
        this.promptMark.setPosition(this.explorer.x, 286 + Math.sin(time * 0.008) * 5);

        if (nearIdx >= 0 && nearIdx !== this.activeClue)
        {
            this.inspectClue(nearIdx);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#111827',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
