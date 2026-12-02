class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 314, 800, 12, 0x334155);
        this.add.rectangle(400, 460, 800, 280, 0x0b101d, 0.92);

        this.add.text(400, 26, 'Branching Dialogue', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        //  Dialogue actors facing each other on the stone path
        this.hero = this.add.image(132, 250, 'monsters', 'hero-warrior').setScale(0.74);
        this.npc = this.add.image(666, 246, 'monsters', 'hero-mage').setScale(0.74).setFlipX(true);

        this.add.text(132, 302, 'HERO', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
            color: '#93c5fd', backgroundColor: '#090d16', padding: { x: 6, y: 2 }
        }).setOrigin(0.5);
        this.npcTag = this.add.text(666, 302, 'ELDER MAGE • NEUTRAL', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold',
            color: '#fde047', backgroundColor: '#090d16', padding: { x: 6, y: 2 }
        }).setOrigin(0.5);

        //  NPC speech bubble
        this.bubbleGfx = this.add.graphics();
        this.npcSpeech = this.add.text(412, 140, '', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#f8fafc', align: 'center', wordWrap: { width: 356 }
        }).setOrigin(0.5);

        this.branchTag = this.add.text(412, 82, 'BRANCH: GATEHOUSE INTRO', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow' ], lifespan: 440, speed: { min: 45, max: 130 },
            scale: { start: 0.38, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(12);

        //  Dialogue tree nodes
        this.nodes = {
            start: {
                tag: 'GATEHOUSE INTRO',
                mood: 'NEUTRAL',
                color: 0x38bdf8,
                line: '"The mountain pass is sealed by shadow.\nWhy do you seek the Keeper\'s Key?"',
                choices: [
                    { label: '"Let me help lift the curse."', next: 'help', mood: 'ALLY', tint: '#4ade80' },
                    { label: '"Hand over the key, old man."', next: 'threat', mood: 'HOSTILE', tint: '#f87171' },
                    { label: '"Never mind. I\'ll find another way."', next: 'leave', mood: 'COOL', tint: '#94a3b8' }
                ]
            },
            help: {
                tag: 'ALLY BRANCH  →  TRUST GAINED',
                mood: 'FRIENDLY ♥',
                color: 0x4ade80,
                line: '"A noble heart! Take my arcane lantern\nand tell me where you will strike first."',
                choices: [
                    { label: '"I will cleanse the sunken shrine."', next: 'endAlly', mood: 'ALLY', tint: '#4ade80' },
                    { label: '"Actually, pay me double first."', next: 'threat', mood: 'HOSTILE', tint: '#f87171' },
                    { label: 'Restart conversation', next: 'start', mood: 'NEUTRAL', tint: '#93c5fd' }
                ]
            },
            threat: {
                tag: 'HOSTILE BRANCH  →  GUARDS ALERTED',
                mood: 'HOSTILE ✕',
                color: 0xef4444,
                line: '"You dare threaten a Keeper?!\nMy ward seals the gate against brigands!"',
                choices: [
                    { label: '"Wait — I spoke hastily. Forgive me."', next: 'help', mood: 'ALLY', tint: '#4ade80' },
                    { label: '"Then I\'ll break the ward myself!"', next: 'endHostile', mood: 'HOSTILE', tint: '#f87171' },
                    { label: 'Restart conversation', next: 'start', mood: 'NEUTRAL', tint: '#93c5fd' }
                ]
            },
            leave: {
                tag: 'DETOUR BRANCH  →  COLD PARTING',
                mood: 'DISTANT',
                color: 0x94a3b8,
                line: '"As you wish, wanderer. The cliff road\nis treacherous without my blessing."',
                choices: [
                    { label: '"Hold on — tell me about the curse."', next: 'help', mood: 'ALLY', tint: '#4ade80' },
                    { label: 'Restart conversation', next: 'start', mood: 'NEUTRAL', tint: '#93c5fd' },
                    { label: '"Farewell, Keeper."', next: 'start', mood: 'NEUTRAL', tint: '#94a3b8' }
                ]
            },
            endAlly: {
                tag: 'OUTCOME: SANCTUARY GATE OPENED',
                mood: 'SWORN ALLY ★',
                color: 0x4ade80,
                line: '"The pass opens for you, champion!\nMay the starlight guide your blade."',
                choices: [
                    { label: 'Replay from Gatehouse Intro', next: 'start', mood: 'NEUTRAL', tint: '#fde047' },
                    { label: 'Try the Hostile path instead', next: 'threat', mood: 'HOSTILE', tint: '#f87171' },
                    { label: 'Try the Detour path instead', next: 'leave', mood: 'COOL', tint: '#94a3b8' }
                ]
            },
            endHostile: {
                tag: 'OUTCOME: BARRED FROM THE KEEP',
                mood: 'ENEMY ☠',
                color: 0xef4444,
                line: '"Guards! Raise the iron portcullis!\nThis outlaw will never cross the bridge!"',
                choices: [
                    { label: 'Replay from Gatehouse Intro', next: 'start', mood: 'NEUTRAL', tint: '#fde047' },
                    { label: 'Try the Helpful path instead', next: 'help', mood: 'ALLY', tint: '#4ade80' },
                    { label: 'Try the Detour path instead', next: 'leave', mood: 'COOL', tint: '#94a3b8' }
                ]
            }
        };

        //  3 interactive response rows
        this.choiceRows = [];
        for (let i = 0; i < 3; i++)
        {
            const y = 368 + i * 54;
            const bg = this.add.rectangle(400, y, 660, 44, 0x1e293b, 0.95)
                .setStrokeStyle(2, 0x475569).setInteractive({ useHandCursor: true });
            const label = this.add.text(92, y, '', {
                fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold', color: '#e2e8f0'
            }).setOrigin(0, 0.5);

            bg.on('pointerover', () =>
            {
                this.autoDemo = false;
                this.highlightChoice(i);
            });
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.pickChoice(i);
            });

            this.choiceRows.push({ bg, label });
        }

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.pickChoice(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.pickChoice(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.pickChoice(2); });

        this.add.text(400, 568, 'Click a dialogue response (or press 1 / 2 / 3) to steer NPC attitude and branch the story', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.selectedIdx = 0;
        this.showNode('start');

        //  Auto-demo cycles highlight & branches smoothly
        this.time.addEvent({
            delay: 950,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.selectedIdx = (this.selectedIdx + 1) % 3;
                this.highlightChoice(this.selectedIdx);
                if (this.selectedIdx === 0)
                {
                    const nextKey = this.currentKey === 'start' ? 'help' : (this.currentKey === 'help' ? 'threat' : 'start');
                    this.showNode(nextKey);
                }
            }
        });
    }

    showNode (key)
    {
        this.currentKey = key;
        const node = this.nodes[key];
        this.branchTag.setText(`BRANCH: ${node.tag}`);
        this.npcTag.setText(`ELDER MAGE • ${node.mood}`);
        this.npcSpeech.setText(node.line);

        //  Redraw speech bubble colored by NPC mood
        this.bubbleGfx.clear();
        this.bubbleGfx.fillStyle(0x111827, 0.94);
        this.bubbleGfx.lineStyle(3, node.color, 1);
        this.bubbleGfx.fillRoundedRect(222, 98, 380, 88, 14);
        this.bubbleGfx.strokeRoundedRect(222, 98, 380, 88, 14);
        this.bubbleGfx.fillTriangle(572, 186, 594, 186, 616, 210);
        this.bubbleGfx.lineBetween(572, 186, 616, 210);
        this.bubbleGfx.lineBetween(594, 186, 616, 210);

        this.tweens.add({ targets: this.npc, y: 236, duration: 120, yoyo: true });
        if (key === 'help' || key === 'endAlly')
        {
            this.sparks.updateConfig({ frame: [ 'green', 'yellow' ] });
            this.sparks.explode(14, 666, 224);
        }
        else if (key === 'threat' || key === 'endHostile')
        {
            this.sparks.updateConfig({ frame: [ 'red' ] });
            this.sparks.explode(14, 666, 224);
        }

        this.highlightChoice(0);
    }

    highlightChoice (idx)
    {
        this.selectedIdx = idx;
        const choices = this.nodes[this.currentKey].choices;
        this.choiceRows.forEach((row, i) =>
        {
            const active = i === idx;
            row.bg.setFillStyle(active ? 0x26354d : 0x1e293b, 0.96);
            row.bg.setStrokeStyle(active ? 2.5 : 1.5, active ? 0xfde047 : 0x475569);
            row.label.setText(`${active ? '▶' : ' '} [${i + 1}]  ${choices[i].label}`);
            row.label.setColor(active ? '#fde047' : '#cbd5e1');
        });
    }

    pickChoice (idx)
    {
        const choice = this.nodes[this.currentKey].choices[idx];
        if (choice)
        {
            this.tweens.add({ targets: this.hero, x: 146, duration: 100, yoyo: true });
            this.showNode(choice.next);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b101d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
