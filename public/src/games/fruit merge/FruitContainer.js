import { FRUITS, pickRandomDropTier } from './FruitCatalog.js';

//  FruitContainer builds the wooden drop bin (Matter.js static walls + floor),
//  controls the aiming drop rail & dashed guide line, spawns falling fruits,
//  and tracks the overflow danger line at the top of the jar.

export default class FruitContainer
{
    constructor (scene, bounds)
    {
        this.scene = scene;
        this.left = bounds.left;
        this.right = bounds.right;
        this.top = bounds.top;
        this.bottom = bounds.bottom;
        this.dangerY = bounds.top + 38;

        this.activeFruits = new Set();
        this.dropX = (this.left + this.right) / 2;
        this.currentTier = pickRandomDropTier();
        this.nextTier = pickRandomDropTier();

        this.canDrop = true;
        this.isGameOver = false;
        this.overflowMs = 0;

        this.buildWalls();

        //  Vertical aim guide line updated as the player positions the next fruit
        this.guideGfx = scene.add.graphics().setDepth(2);

        //  Horizontal dashed danger line across the top of the jar
        this.dangerGfx = scene.add.graphics().setDepth(12);
        this.drawDangerLine(0xd64545, 0.45);

        //  Non-physics preview sprite perched on the top drop rail
        this.preview = scene.add.image(this.dropX, this.top - 10, FRUITS[this.currentTier].key)
            .setDepth(10);

        this.drawGuideLine();
    }

    buildWalls ()
    {
        const width = this.right - this.left;
        const height = this.bottom - this.top;
        const centerX = (this.left + this.right) / 2;
        const centerY = (this.top + this.bottom) / 2;
        const wallThick = 24;

        //  Visual warm translucent container interior + oak frame
        this.scene.add.rectangle(centerX, centerY, width, height, 0xfffaf0, 0.92).setDepth(0);

        const frame = this.scene.add.graphics().setDepth(11);
        frame.fillStyle(0xc98a4b, 1);
        frame.fillRoundedRect(this.left - 12, this.top, 12, height + 12, 4);
        frame.fillRoundedRect(this.right, this.top, 12, height + 12, 4);
        frame.fillRoundedRect(this.left - 12, this.bottom, width + 24, 14, 5);
        frame.lineStyle(2, 0x7c5032, 1);
        frame.strokeRoundedRect(this.left - 12, this.top, 12, height + 12, 4);
        frame.strokeRoundedRect(this.right, this.top, 12, height + 12, 4);
        frame.strokeRoundedRect(this.left - 12, this.bottom, width + 24, 14, 5);

        //  Static Matter.js walls and floor containing the physics fruits
        const wallOpts = { isStatic: true, friction: 0.3, restitution: 0.1 };
        this.scene.matter.add.rectangle(this.left - (wallThick / 2), centerY - 60, wallThick, height + 160, wallOpts);
        this.scene.matter.add.rectangle(this.right + (wallThick / 2), centerY - 60, wallThick, height + 160, wallOpts);
        this.scene.matter.add.rectangle(centerX, this.bottom + (wallThick / 2), width + (wallThick * 2), wallThick, wallOpts);
    }

    drawGuideLine ()
    {
        this.guideGfx.clear();

        if (!this.canDrop || this.isGameOver)
        {
            return;
        }

        this.guideGfx.lineStyle(2, 0xc98a4b, 0.35);

        for (let y = this.top + 8; y < this.bottom - 6; y += 14)
        {
            this.guideGfx.lineBetween(this.dropX, y, this.dropX, Math.min(y + 7, this.bottom - 6));
        }
    }

    drawDangerLine (color, alpha)
    {
        this.dangerGfx.clear();
        this.dangerGfx.lineStyle(2, color, alpha);

        for (let x = this.left + 6; x < this.right - 6; x += 14)
        {
            this.dangerGfx.lineBetween(x, this.dangerY, Math.min(x + 8, this.right - 6), this.dangerY);
        }
    }

    setAimX (worldX)
    {
        if (this.isGameOver)
        {
            return;
        }

        const radius = FRUITS[this.currentTier].radius;
        this.dropX = Phaser.Math.Clamp(worldX, this.left + radius + 4, this.right - radius - 4);
        this.preview.x = this.dropX;
        this.drawGuideLine();
    }

    dropCurrentFruit (onNextChanged)
    {
        if (!this.canDrop || this.isGameOver)
        {
            return;
        }

        this.canDrop = false;
        this.preview.setVisible(false);
        this.guideGfx.clear();

        this.spawnFruit(this.dropX, this.top - 10, this.currentTier, false);

        //  Queue the next fruit tier and notify the HUD preview
        this.currentTier = this.nextTier;
        this.nextTier = pickRandomDropTier();

        if (onNextChanged)
        {
            onNextChanged(this.nextTier);
        }

        //  Short cooldown prevents accidental double-drops while keeping pace snappy
        this.scene.time.delayedCall(420, () =>
        {
            if (this.isGameOver)
            {
                return;
            }

            this.canDrop = true;
            this.preview.setTexture(FRUITS[this.currentTier].key);
            this.setAimX(this.dropX);
            this.preview.setVisible(true);
            this.drawGuideLine();
        });
    }

    spawnFruit (x, y, tier, isMerged)
    {
        const spec = FRUITS[tier];

        //  Clamp inside bin margins so newly merged larger fruits never clip through walls
        const safeX = Phaser.Math.Clamp(x, this.left + spec.radius + 2, this.right - spec.radius - 2);
        const safeY = Math.min(y, this.bottom - spec.radius - 2);

        const fruit = this.scene.matter.add.image(safeX, safeY, spec.key, null, {
            shape: { type: 'circle', radius: spec.radius },
            restitution: 0.2,
            friction: 0.35,
            frictionAir: 0.008,
            density: 0.002 + (tier * 0.0005)
        });

        fruit.setDepth(5);
        fruit.setData('tier', tier);
        fruit.setData('merged', false);
        fruit.setData('bornAt', this.scene.time.now);

        if (isMerged)
        {
            //  Playful pop-in scale tween on merged fruits
            fruit.setScale(0.65);
            this.scene.tweens.add({
                targets: fruit,
                scale: 1,
                duration: 180,
                ease: 'Back.easeOut'
            });
        }

        this.activeFruits.add(fruit);
        return fruit;
    }

    removeFruit (fruit)
    {
        this.activeFruits.delete(fruit);
        fruit.destroy();
    }

    updateOverflow (time, delta, onOverflow)
    {
        if (this.isGameOver)
        {
            return;
        }

        //  Check if any fruit older than 1.2s is resting above the red danger line
        let overflowing = false;

        for (const fruit of this.activeFruits)
        {
            if (!fruit.active || !fruit.body)
            {
                continue;
            }

            const age = time - fruit.getData('bornAt');
            const radius = FRUITS[fruit.getData('tier')].radius;

            if (age > 1200 && (fruit.y - radius) < this.dangerY)
            {
                overflowing = true;
                break;
            }
        }

        if (overflowing)
        {
            this.overflowMs += delta;
            const pulse = 0.45 + (Math.abs(Math.sin(time * 0.015)) * 0.55);
            this.drawDangerLine(0xff2222, pulse);

            if (this.overflowMs >= 2200)
            {
                this.isGameOver = true;
                this.canDrop = false;
                this.preview.setVisible(false);
                this.guideGfx.clear();

                if (onOverflow)
                {
                    onOverflow();
                }
            }
        }
        else if (this.overflowMs > 0)
        {
            this.overflowMs = 0;
            this.drawDangerLine(0xd64545, 0.45);
        }
    }
}
