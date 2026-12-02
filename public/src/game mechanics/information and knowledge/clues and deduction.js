class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x3a2e2b);

        this.add.text(400, 26, 'Clues & Deduction', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#120c0a', strokeThickness: 5
        }).setOrigin(0.5);

        //  Case file status banner
        this.statusText = this.add.text(400, 62, 'CASE #1: WHO STOLE THE ROYAL CROWN?', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Suspect board frame
        this.add.rectangle(400, 204, 748, 224, 0x161214, 0.85).setStrokeStyle(2, 0x78716c);
        this.add.text(44, 102, 'SUSPECTS  (Click portrait to ACCUSE, or [X] to eliminate)', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#d6d3d1'
        });

        //  Evidence tray frame
        this.add.rectangle(400, 412, 748, 162, 0x111827, 0.88).setStrokeStyle(2, 0x475569);
        this.add.text(44, 342, 'EVIDENCE CLUE CARDS  (Click a card to gather & apply clue)', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#93c5fd'
        });

        this.suspectDefs = [
            { id: 'assassin', name: 'VEX', frame: 'assassin', tags: 'HOOD • BLADE', sc: 0.54 },
            { id: 'mage', name: 'ORIN', frame: 'hero-mage', tags: 'ROBE • STAFF', sc: 0.52 },
            { id: 'swash', name: 'KAEL', frame: 'swashbuckler', tags: 'HAT • BLADE', sc: 0.54 },
            { id: 'hobgoblin', name: 'SKRIT', frame: 'hobgoblin', tags: 'GREEN • CLAW', sc: 0.52 },
            { id: 'cultist', name: 'MARROW', frame: 'cultist', tags: 'HOOD • RUNE', sc: 0.54 }
        ];

        this.cases = [
            {
                culprit: 2,
                clues: [
                    { title: 'CLUE 1', text: 'Guard saw NO hood\nor robe near vault.', eliminates: [ 0, 1, 4 ] },
                    { title: 'CLUE 2', text: 'Clean steel blade\ncut the lock chain.', eliminates: [ 1, 3, 4 ] },
                    { title: 'CLUE 3', text: 'Red feather dropped\nfrom a wide hat.', eliminates: [ 0, 1, 3, 4 ] },
                    { title: 'CLUE 4', text: 'No green skin or\nclaw marks found.', eliminates: [ 3 ] }
                ]
            },
            {
                culprit: 0,
                clues: [
                    { title: 'CLUE 1', text: 'Culprit wore a dark\nhood over their face.', eliminates: [ 2, 3 ] },
                    { title: 'CLUE 2', text: 'Sharp blade sliced\nthe tapestry.', eliminates: [ 1, 3, 4 ] },
                    { title: 'CLUE 3', text: 'No magic staff or\nglowing runes used.', eliminates: [ 1, 4 ] },
                    { title: 'CLUE 4', text: 'Fled silently without\nwearing any hat.', eliminates: [ 2 ] }
                ]
            }
        ];

        //  New Case button
        const newBtn = this.add.rectangle(698, 518, 128, 30, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd).setInteractive({ useHandCursor: true });
        this.add.text(698, 518, 'NEW CASE', { fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
        newBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.caseIdx = (this.caseIdx + 1) % this.cases.length;
            this.setupCase(false);
        });

        this.verdictText = this.add.text(320, 518, 'Inspect clues to eliminate innocents, then click the culprit to accuse!', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#cbd5e1'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow' ], lifespan: 480, speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(20);

        this.add.text(400, 570, 'Click Clue Cards below to uncover evidence and rule out suspects — click the remaining suspect to verify your answer', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.markGfx = this.add.graphics().setDepth(12);
        this.suspectNodes = [];
        this.clueNodes = [];
        this.caseIdx = 0;
        this.autoDemo = true;

        this.buildSuspectRow();
        this.setupCase(true);

        //  Auto-demo reveals clue 3 shortly after boot so thumbnail shows crisp X marks + green culprit ring
        this.time.delayedCall(520, () =>
        {
            if (this.autoDemo)
            {
                this.revealClue(2, true);
                this.accuseSuspect(this.cases[this.caseIdx].culprit);
            }
        });

        this.time.addEvent({
            delay: 3600,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.caseIdx = (this.caseIdx + 1) % this.cases.length;
                this.setupCase(false);
                this.time.delayedCall(550, () => this.autoDemo && this.revealClue(0, true));
                this.time.delayedCall(1250, () => this.autoDemo && this.revealClue(1, true));
                this.time.delayedCall(1950, () => this.autoDemo && this.revealClue(2, true));
                this.time.delayedCall(2500, () => this.autoDemo && this.accuseSuspect(this.cases[this.caseIdx].culprit));
            }
        });
    }

    buildSuspectRow ()
    {
        this.suspectDefs.forEach((s, i) =>
        {
            const x = 112 + i * 144;
            const y = 212;
            const card = this.add.rectangle(x, y, 128, 174, 0x1f2937, 0.95)
                .setStrokeStyle(2, 0x64748b).setInteractive({ useHandCursor: true });
            const portrait = this.add.image(x, y - 24, 'monsters', s.frame).setScale(s.sc);
            const name = this.add.text(x, y + 36, s.name, {
                fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#f8fafc'
            }).setOrigin(0.5);
            const tags = this.add.text(x, y + 54, s.tags, {
                fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8'
            }).setOrigin(0.5);

            //  Manual cross-out toggle button
            const xBtn = this.add.rectangle(x + 46, y - 70, 24, 22, 0x334155)
                .setStrokeStyle(1, 0x94a3b8).setInteractive({ useHandCursor: true }).setDepth(14);
            this.add.text(x + 46, y - 70, 'X', {
                fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#fca5a5'
            }).setOrigin(0.5).setDepth(15);

            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.accuseSuspect(i);
            });
            xBtn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.eliminated[i] = !this.eliminated[i];
                this.redrawMarks();
            });

            this.suspectNodes.push({ x, y, card, portrait, name, tags });
        });
    }

    setupCase (preSeed)
    {
        this.clueNodes.forEach((n) => n.container.destroy());
        this.clueNodes = [];
        this.eliminated = [ false, false, false, false, false ];
        this.solvedIdx = -1;

        const c = this.cases[this.caseIdx];
        this.statusText.setText(`CASE #${this.caseIdx + 1}: DEDUCE WHO STOLE THE ROYAL CROWN`);
        this.verdictText.setText('Gather clues to rule out suspects, then click the culprit to accuse!').setColor('#cbd5e1');

        c.clues.forEach((clue, i) =>
        {
            const cx = 136 + i * 176;
            const cy = 424;
            const container = this.add.container(cx, cy);
            const bg = this.add.rectangle(0, 0, 162, 108, 0x1e293b)
                .setStrokeStyle(2, 0x60a5fa, 0.7).setInteractive({ useHandCursor: true });
            const title = this.add.text(0, -34, `${clue.title}  [?]`, {
                fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#93c5fd'
            }).setOrigin(0.5);
            const body = this.add.text(0, 10, 'Click to inspect\nevidence card', {
                fontFamily: 'Arial', fontSize: '12px', color: '#94a3b8', align: 'center'
            }).setOrigin(0.5);

            container.add([ bg, title, body ]);
            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.revealClue(i, true);
            });

            this.clueNodes.push({ container, bg, title, body, revealed: false, clue });
        });

        if (preSeed)
        {
            this.revealClue(0, true);
            this.revealClue(1, true);
        }

        this.redrawMarks();
    }

    revealClue (idx, applyMarks)
    {
        const node = this.clueNodes[idx];
        if (!node || node.revealed)
        {
            return;
        }
        node.revealed = true;
        node.bg.setFillStyle(0x272017).setStrokeStyle(2, 0xfacc15);
        node.title.setText(`✎ ${node.clue.title}`).setColor('#fde047');
        node.body.setText(node.clue.text).setColor('#fef3c7');

        if (applyMarks)
        {
            node.clue.eliminates.forEach((sIdx) =>
            {
                this.eliminated[sIdx] = true;
            });
            this.redrawMarks();
        }
    }

    accuseSuspect (idx)
    {
        const culprit = this.cases[this.caseIdx].culprit;
        const node = this.suspectNodes[idx];
        if (idx === culprit)
        {
            this.solvedIdx = idx;
            this.eliminated[idx] = false;
            this.verdictText.setText(`✓ CASE SOLVED! ${this.suspectDefs[idx].name} IS THE CULPRIT!`).setColor('#4ade80');
            this.sparks.explode(18, node.x, node.y - 16);
        }
        else
        {
            this.verdictText.setText(`✗ WRONG! ${this.suspectDefs[idx].name} HAS AN ALIBI — CHECK THE CLUES!`).setColor('#f87171');
            this.cameras.main.shake(120, 0.008);
        }
        this.redrawMarks();
    }

    redrawMarks ()
    {
        this.markGfx.clear();
        this.suspectNodes.forEach((n, i) =>
        {
            const elim = this.eliminated[i];
            const solved = this.solvedIdx === i;
            n.portrait.setAlpha(elim ? 0.35 : 1);
            n.card.setStrokeStyle(solved ? 4 : 2, solved ? 0x4ade80 : (elim ? 0xef4444 : 0x64748b));

            if (elim)
            {
                this.markGfx.lineStyle(5, 0xef4444, 0.92);
                this.markGfx.lineBetween(n.x - 42, n.y - 58, n.x + 42, n.y + 24);
                this.markGfx.lineBetween(n.x + 42, n.y - 58, n.x - 42, n.y + 24);
            }
            if (solved)
            {
                this.markGfx.lineStyle(4, 0x4ade80, 1);
                this.markGfx.strokeCircle(n.x, n.y - 24, 42);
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
