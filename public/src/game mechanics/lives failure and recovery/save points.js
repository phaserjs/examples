class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Safe Room (left) vs Risky Crypt Corridor (right)
        this.add.rectangle(195, 310, 350, 320, 0x0ea5e9, 0.08).setStrokeStyle(1.5, 0x38bdf8, 0.35);
        this.add.rectangle(590, 310, 380, 320, 0xef4444, 0.07).setStrokeStyle(1.5, 0xf87171, 0.3);

        //  Stone dungeon floor
        this.add.rectangle(400, 515, 800, 170, 0x111521, 0.95);
        this.add.rectangle(400, 432, 800, 5, 0x475569);

        //  Title
        this.add.text(400, 26, 'Save Points', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(195, 168, 'SAFE ROOM — SAVE POINT', {
            font: 'bold 13px Arial',
            fill: '#7dd3fc'
        }).setOrigin(0.5);
        this.add.text(590, 168, 'DANGER ZONE — UNSAVED RISK', {
            font: 'bold 13px Arial',
            fill: '#fca5a5'
        }).setOrigin(0.5);

        //  Typewriter / Save Shrine Pedestal at x = 148
        const deskGfx = this.add.graphics();
        deskGfx.fillStyle(0x334155, 1);
        deskGfx.fillRoundedRect(108, 376, 80, 56, 6);
        deskGfx.lineStyle(2, 0x38bdf8, 0.9);
        deskGfx.strokeRoundedRect(108, 376, 80, 56, 6);
        //  Typewriter keys + paper sheet
        deskGfx.fillStyle(0x0f172a, 1);
        deskGfx.fillRoundedRect(120, 356, 56, 24, 4);
        deskGfx.fillStyle(0xe2e8f0, 1);
        deskGfx.fillRect(130, 336, 36, 22);
        deskGfx.fillStyle(0x64748b, 1);
        deskGfx.fillRect(135, 342, 26, 3);
        deskGfx.fillRect(135, 349, 20, 3);

        //  Ambient save-point aura particles
        this.add.particles(148, 366, 'flares', {
            frame: [ 'blue', 'white' ],
            x: { min: -30, max: 30 },
            speedY: { min: -42, max: -14 },
            lifespan: 1200,
            scale: { start: 0.28, end: 0 },
            alpha: { start: 0.7, end: 0 },
            frequency: 140,
            blendMode: 'ADD'
        });

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'blue', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 500,
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Hero + Dungeon Enemy + Risky Treasure
        this.groundY = 432;
        this.hero = this.add.image(226, this.groundY, 'monsters', 'hero-mage').setOrigin(0.5, 1).setScale(0.68);
        this.skeleton = this.add.image(615, this.groundY, 'monsters', 'skeletalwarrior').setOrigin(0.5, 1).setScale(0.74).setFlipX(true);
        this.skelDir = -1;

        this.treasure = this.add.image(715, this.groundY - 34, 'diamond').setScale(1.25);
        this.tweens.add({ targets: this.treasure, y: this.groundY - 46, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Top HUD: Saved vs Unsaved Gold
        this.add.rectangle(400, 82, 650, 50, 0x0f172a, 0.88).setStrokeStyle(2, 0x475569);
        this.savedText = this.add.text(230, 82, 'SAVED SLOT 1: 400g', {
            font: 'bold 17px Courier',
            fill: '#4ade80'
        }).setOrigin(0.5);
        this.unsavedText = this.add.text(565, 82, 'UNSAVED LOOT: +150g', {
            font: 'bold 17px Courier',
            fill: '#facc15'
        }).setOrigin(0.5);

        //  RPG "SAVING PROGRESS" Modal Dialog
        this.saveModal = this.add.container(400, 248).setDepth(15);
        const modalBg = this.add.rectangle(0, 0, 310, 108, 0x0f172a, 0.96).setStrokeStyle(2.5, 0x4ade80);
        this.modalTitle = this.add.text(0, -30, 'SAVING TO SLOT 1...', {
            font: 'bold 17px Courier',
            fill: '#ffffff'
        }).setOrigin(0.5);
        this.modalSub = this.add.text(0, 30, 'Locking 550g into Safe Storage', {
            font: '13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
        this.saveBarGfx = this.add.graphics();
        this.saveModal.add([ modalBg, this.modalTitle, this.modalSub, this.saveBarGfx ]);

        //  Interactive Buttons
        this.makeBtn(295, 488, 178, 38, 'SAVE AT SHRINE (E)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.trySave();
        });
        this.makeBtn(505, 488, 184, 38, 'LOAD LAST SAVE (L)', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.loadLastSave('RELOADED LAST SAVE!');
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyE = this.input.keyboard.addKey('E');
        this.keyL = this.input.keyboard.addKey('L');
        this.keyE.on('down', () =>
        {
            if (this.isSaving)
            {
                return;
            }
            this.autoDemo = false;
            this.trySave();
        });
        this.keyL.on('down', () =>
        {
            if (this.isSaving)
            {
                return;
            }
            this.autoDemo = false;
            this.loadLastSave('RELOADED LAST SAVE!');
        });
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS to Explore  |  E at Shrine to Save Loot  |  L or Skeleton Hit reloads Last Save (loses unsaved gold)', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.savedGold = 400;
        this.unsavedGold = 150;
        this.isSaving = false;
        this.saveProgress = 0;
        this.autoDemo = true;
        this.demoPhase = 'saving';
        this.demoTimer = 0;

        //  Start actively saving right at the shrine so the RPG SAVING dialog & progress bar appear cleanly at ~800ms
        this.beginSaveAnimation();
    }

    makeBtn (x, y, w, h, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, w, h, color, 0.9)
            .setStrokeStyle(2, 0xffffff, 0.5)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    trySave ()
    {
        if (this.isSaving)
        {
            return;
        }
        if (Math.abs(this.hero.x - 175) > 130)
        {
            const warn = this.add.text(this.hero.x, this.hero.y - 120, 'MOVE TO SAFE ROOM TO SAVE!', {
                font: 'bold 15px Arial',
                fill: '#fca5a5',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.tweens.add({ targets: warn, y: warn.y - 34, alpha: 0, duration: 900, onComplete: () => warn.destroy() });
            return;
        }
        this.beginSaveAnimation();
    }

    beginSaveAnimation ()
    {
        this.isSaving = true;
        this.saveProgress = 0.25;
        this.saveModal.setVisible(true);
        this.modalTitle.setText('SAVING TO SLOT 1...').setColor('#ffffff');
        this.modalSub.setText(`Locking ${this.savedGold + this.unsavedGold}g into Safe Storage`);
    }

    finishSave ()
    {
        this.isSaving = false;
        this.savedGold += this.unsavedGold;
        this.unsavedGold = 0;
        this.updateHUD();
        this.burst.explode(20, 148, 360);
        this.modalTitle.setText('GAME SAVED!').setColor('#4ade80');
        this.modalSub.setText(`Slot 1 Updated — ${this.savedGold}g Secured`);

        this.time.delayedCall(750, () =>
        {
            if (!this.isSaving)
            {
                this.saveModal.setVisible(false);
            }
        });
    }

    loadLastSave (msg)
    {
        const lost = this.unsavedGold;
        this.isSaving = false;
        this.saveModal.setVisible(false);
        this.unsavedGold = 0;
        this.hero.setPosition(226, this.groundY).setFlipX(false);
        this.treasure.setVisible(true);
        this.updateHUD();
        this.burst.explode(18, this.hero.x, this.hero.y - 50);

        const text = lost > 0 ? `${msg} (-${lost}g unsaved lost)` : msg;
        const pop = this.add.text(400, 134, text, {
            font: 'bold 17px Arial',
            fill: lost > 0 ? '#f87171' : '#38bdf8',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 112, alpha: 0, duration: 1200, onComplete: () => pop.destroy() });
    }

    updateHUD ()
    {
        this.savedText.setText(`SAVED SLOT 1: ${this.savedGold}g`);
        this.unsavedText.setText(`UNSAVED LOOT: +${this.unsavedGold}g`);
        this.unsavedText.setColor(this.unsavedGold > 0 ? '#facc15' : '#94a3b8');
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Patrol skeleton in the danger zone
        this.skeleton.x += this.skelDir * 72 * dt;
        if (this.skeleton.x < 465)
        {
            this.skelDir = 1;
            this.skeleton.setFlipX(false);
        }
        else if (this.skeleton.x > 655)
        {
            this.skelDir = -1;
            this.skeleton.setFlipX(true);
        }

        //  Animate save progress bar inside modal
        if (this.isSaving)
        {
            this.saveProgress = Math.min(1, this.saveProgress + dt * 0.58);
            this.saveBarGfx.clear();
            this.saveBarGfx.fillStyle(0x1e293b, 1);
            this.saveBarGfx.fillRoundedRect(-122, -6, 244, 20, 6);
            this.saveBarGfx.fillStyle(0x22c55e, 1);
            this.saveBarGfx.fillRoundedRect(-119, -3, 238 * this.saveProgress, 14, 4);

            if (this.saveProgress >= 1)
            {
                this.finishSave();
            }
            return;
        }

        if (this.autoDemo)
        {
            this.demoTimer += dt;
            if (this.demoTimer < 1.8)
            {
                this.hero.x = Math.min(485, this.hero.x + 150 * dt);
                this.hero.setFlipX(false);
            }
            else if (this.demoTimer < 3.4)
            {
                this.hero.x = Math.max(226, this.hero.x - 165 * dt);
                this.hero.setFlipX(true);
            }
            else
            {
                this.demoTimer = 0;
                this.unsavedGold = 150;
                this.updateHUD();
                this.hero.setFlipX(false);
                this.beginSaveAnimation();
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.hero.x = Math.max(165, this.hero.x - 230 * dt);
                this.hero.setFlipX(true);
            }
            else if (this.cursors.right.isDown)
            {
                this.hero.x = Math.min(740, this.hero.x + 230 * dt);
                this.hero.setFlipX(false);
            }
        }

        //  Collect risky treasure gem
        if (this.treasure.visible && Math.abs(this.hero.x - this.treasure.x) < 42)
        {
            this.treasure.setVisible(false);
            this.unsavedGold += 250;
            this.updateHUD();
            this.burst.explode(16, this.treasure.x, this.treasure.y);
            this.time.delayedCall(2600, () => this.treasure.setVisible(true));
        }

        //  Skeleton hit reloads last save (wiping unsaved loot)
        if (!this.autoDemo && Math.abs(this.hero.x - this.skeleton.x) < 46)
        {
            this.cameras.main.shake(150, 0.008);
            this.loadLastSave('DEFEATED! RELOADED SAVE');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121520',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
