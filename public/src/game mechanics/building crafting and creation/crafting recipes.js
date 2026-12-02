class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('wood', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x475569);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.92);

        this.add.text(400, 26, 'Crafting Recipes', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.materials = [
            { id: 'wood', name: 'Wood', tex: 'wood', frame: null, color: 0xb45309 },
            { id: 'gold', name: 'Gold', tex: 'match3', frame: 'Match3_Icon_24', color: 0xfacc15 },
            { id: 'ruby', name: 'Ruby', tex: 'match3', frame: 'Match3_Icon_17', color: 0xef4444 },
            { id: 'emerald', name: 'Emerald', tex: 'match3', frame: 'Match3_Icon_18', color: 0x22c55e }
        ];

        this.recipes = [
            {
                name: 'Star Pick',
                tex: 'star',
                frame: null,
                pattern: [
                    'gold', 'gold', 'gold',
                    null, 'wood', null,
                    null, 'wood', null
                ]
            },
            {
                name: 'Sun Amulet',
                tex: 'match3',
                frame: 'Match3_Icon_28',
                pattern: [
                    null, 'gold', null,
                    'gold', 'ruby', 'gold',
                    null, 'gold', null
                ]
            },
            {
                name: 'Aegis Orb',
                tex: 'match3',
                frame: 'Match3_Icon_23',
                pattern: [
                    'wood', null, 'wood',
                    null, 'emerald', null,
                    'wood', null, 'wood'
                ]
            }
        ];

        this.selectedMat = 'gold';
        this.gridData = new Array(9).fill(null);
        this.gridIcons = new Array(9).fill(null);
        this.craftedCount = 0;
        this.matchedRecipe = null;
        this.autoDemo = true;
        this.demoStep = 0;

        //  Status pill
        this.add.rectangle(400, 74, 480, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0x64748b);
        this.statusText = this.add.text(400, 74, 'MATCH A 3x3 PATTERN TO CRAFT  |  CRAFTED: 0', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Left material palette
        this.add.text(78, 134, 'MATERIALS', { font: 'bold 14px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        this.paletteBtns = [];
        this.materials.forEach((mat, idx) =>
        {
            const py = 180 + idx * 72;
            const bg = this.add.rectangle(78, py, 108, 60, 0x1e293b, 0.95)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            const icon = mat.frame
                ? this.add.image(50, py, mat.tex, mat.frame)
                : this.add.image(50, py, mat.tex);
            icon.setDisplaySize(36, 36);

            this.add.text(74, py, mat.name, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);

            bg.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.selectedMat = mat.id;
                this.refreshPalette();
            });
            this.paletteBtns.push({ id: mat.id, bg });
        });

        //  3x3 Crafting Table
        const gx0 = 212;
        const gy0 = 192;
        const cell = 72;
        this.add.text(gx0 + cell, 134, 'CRAFTING GRID', { font: 'bold 14px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        this.slotRects = [];
        for (let i = 0; i < 9; i++)
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const sx = gx0 + col * cell;
            const sy = gy0 + row * cell;
            const slot = this.add.rectangle(sx, sy, 66, 66, 0x0f172a, 0.92)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            slot.on('pointerover', () => slot.setStrokeStyle(3, 0x38bdf8));
            slot.on('pointerout', () => slot.setStrokeStyle(2, this.gridData[i] ? 0x94a3b8 : 0x475569));
            slot.on('pointerdown', (pointer) =>
            {
                this.autoDemo = false;
                if (pointer.rightButtonDown() || this.gridData[i] === this.selectedMat)
                {
                    this.setCell(i, null);
                }
                else
                {
                    this.setCell(i, this.selectedMat);
                }
            });
            this.slotRects.push(slot);
        }

        const clearBtn = this.add.rectangle(gx0 + cell, 412, 144, 38, 0x334155)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(gx0 + cell, 412, 'CLEAR GRID', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        clearBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.clearGrid();
        });

        //  Arrow and Output Slot
        this.add.text(426, 264, '→', { font: 'bold 40px Arial', fill: '#facc15' }).setOrigin(0.5);
        this.add.text(514, 184, 'OUTPUT', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.outputBox = this.add.rectangle(514, 264, 108, 108, 0x0f172a, 0.95).setStrokeStyle(3, 0x475569);
        this.outputIcon = this.add.image(514, 264, 'star').setDisplaySize(72, 72).setVisible(false);
        this.outputLabel = this.add.text(514, 336, 'No Match', { font: 'bold 15px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.craftBtn = this.add.rectangle(514, 392, 134, 42, 0x334155)
            .setStrokeStyle(2, 0x475569)
            .setInteractive({ useHandCursor: true });
        this.craftBtnText = this.add.text(514, 392, 'CRAFT ITEM', { font: 'bold 14px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.craftBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.craftItem();
        });

        //  Recipe Book panel on the right
        this.add.rectangle(690, 304, 190, 326, 0x0f172a, 0.88).setStrokeStyle(2, 0x334155);
        this.add.text(690, 158, 'RECIPE BOOK', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.recipes.forEach((rec, rIdx) =>
        {
            const ry = 216 + rIdx * 92;
            const card = this.add.rectangle(690, ry, 172, 78, 0x1e293b, 0.95)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            //  Mini 3x3 recipe preview
            const gfx = this.add.graphics();
            for (let c = 0; c < 9; c++)
            {
                const mx = 616 + (c % 3) * 16;
                const my = ry - 20 + Math.floor(c / 3) * 16;
                const matId = rec.pattern[c];
                const col = matId ? this.materials.find((m) => m.id === matId).color : 0x0f172a;
                gfx.fillStyle(col, 1);
                gfx.fillRect(mx, my, 13, 13);
                gfx.lineStyle(1, 0x475569, 1);
                gfx.strokeRect(mx, my, 13, 13);
            }

            const rIcon = rec.frame
                ? this.add.image(734, ry - 8, rec.tex, rec.frame)
                : this.add.image(734, ry - 8, rec.tex);
            rIcon.setDisplaySize(38, 38);
            this.add.text(734, ry + 22, rec.name, { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

            card.on('pointerover', () => card.setStrokeStyle(2, 0xfacc15));
            card.on('pointerout', () => card.setStrokeStyle(2, 0x475569));
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.loadRecipe(rIdx);
            });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            lifespan: 420,
            speed: { min: 65, max: 145 },
            scale: { start: 0.25, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.input.mouse.disableContextMenu();
        this.refreshPalette();

        //  Pre-fill the complete Star Pick recipe so Output & green Craft button gleam right away
        this.loadRecipe(0);

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.matchedRecipe)
                {
                    this.craftItem();
                }
                this.demoStep = (this.demoStep + 1) % this.recipes.length;
                this.time.delayedCall(550, () =>
                {
                    if (this.autoDemo)
                    {
                        this.loadRecipe(this.demoStep);
                    }
                });
            }
        });

        this.add.text(400, 568, 'Pick a Material (left) & click Grid Slots to craft, or click any Recipe Card (right) to load its pattern!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    refreshPalette ()
    {
        this.paletteBtns.forEach((btn) =>
        {
            const active = btn.id === this.selectedMat;
            btn.bg.setFillStyle(active ? 0x334155 : 0x1e293b);
            btn.bg.setStrokeStyle(active ? 3 : 2, active ? 0xfacc15 : 0x475569);
        });
    }

    setCell (index, matId, animate = true)
    {
        this.gridData[index] = matId;
        if (this.gridIcons[index])
        {
            this.gridIcons[index].destroy();
            this.gridIcons[index] = null;
        }

        const slot = this.slotRects[index];
        slot.setStrokeStyle(2, matId ? 0x94a3b8 : 0x475569);

        if (matId)
        {
            const mat = this.materials.find((m) => m.id === matId);
            const icon = mat.frame
                ? this.add.image(slot.x, slot.y, mat.tex, mat.frame)
                : this.add.image(slot.x, slot.y, mat.tex);
            icon.setDisplaySize(46, 46);
            this.gridIcons[index] = icon;

            if (animate)
            {
                icon.setScale(0.1);
                this.tweens.add({ targets: icon, displayWidth: 46, displayHeight: 46, duration: 180, ease: 'Back.easeOut' });
            }
        }
        this.checkRecipes();
    }

    clearGrid ()
    {
        for (let i = 0; i < 9; i++)
        {
            this.setCell(i, null, false);
        }
    }

    loadRecipe (recipeIdx)
    {
        const rec = this.recipes[recipeIdx];
        for (let i = 0; i < 9; i++)
        {
            this.setCell(i, rec.pattern[i], true);
        }
    }

    checkRecipes ()
    {
        this.matchedRecipe = this.recipes.find((rec) =>
            rec.pattern.every((req, idx) => req === this.gridData[idx])
        ) || null;

        if (this.matchedRecipe)
        {
            const rec = this.matchedRecipe;
            this.outputIcon.setTexture(rec.tex, rec.frame || undefined).setDisplaySize(70, 70).setVisible(true);
            this.outputBox.setStrokeStyle(3, 0xfacc15);
            this.outputLabel.setText(rec.name).setColor('#fde047');
            this.craftBtn.setFillStyle(0x16a34a).setStrokeStyle(2, 0x86efac);
            this.craftBtnText.setColor('#ffffff');
            this.sparks.explode(14, 514, 264);
        }
        else
        {
            this.outputIcon.setVisible(false);
            this.outputBox.setStrokeStyle(3, 0x475569);
            this.outputLabel.setText('No Match').setColor('#94a3b8');
            this.craftBtn.setFillStyle(0x334155).setStrokeStyle(2, 0x475569);
            this.craftBtnText.setColor('#94a3b8');
        }
    }

    craftItem ()
    {
        if (!this.matchedRecipe)
        {
            return;
        }
        const craftedName = this.matchedRecipe.name;
        this.craftedCount++;
        this.statusText.setText(`CRAFTED ${craftedName.toUpperCase()}!  |  TOTAL CRAFTED: ${this.craftedCount}`);
        this.sparks.explode(26, 514, 264);

        const pop = this.add.text(514, 206, `+1 ${craftedName}!`, {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 158, alpha: 0, duration: 850, onComplete: () => pop.destroy() });

        this.clearGrid();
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
