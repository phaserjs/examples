import { FRUITS } from './FruitCatalog.js';

//  MergeSystem listens to Matter.js collisionstart events, pairs identical
//  touching fruit tiers safely (preventing double-merges), spawns the evolved
//  fruit at their midpoint, and triggers particle bursts + floating popups.

export default class MergeSystem
{
    constructor (scene, container, onScore)
    {
        this.scene = scene;
        this.container = container;
        this.onScore = onScore;

        //  Shared confetti burst emitter tinted per merged fruit
        this.sparks = scene.add.particles(0, 0, 'mergeSpark', {
            speed: { min: 55, max: 180 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 420,
            emitting: false
        }).setDepth(14);

        this.handleCollision = (event) => this.onCollisionStart(event);
        scene.matter.world.on('collisionstart', this.handleCollision);

        //  Clean up the Matter listener if the scene shuts down or restarts
        scene.events.once('shutdown', () =>
        {
            scene.matter.world.off('collisionstart', this.handleCollision);
        });
    }

    onCollisionStart (event)
    {
        if (this.container.isGameOver)
        {
            return;
        }

        const merges = [];

        for (const pair of event.pairs)
        {
            const a = pair.bodyA.gameObject;
            const b = pair.bodyB.gameObject;

            if (!a || !b || !a.active || !b.active)
            {
                continue;
            }

            const tierA = a.getData('tier');
            const tierB = b.getData('tier');

            if (tierA === undefined || tierA !== tierB)
            {
                continue;
            }

            //  Guard flag ensures a fruit touching two twins only merges once this step
            if (a.getData('merged') || b.getData('merged'))
            {
                continue;
            }

            a.setData('merged', true);
            b.setData('merged', true);

            merges.push({ a, b, tier: tierA });
        }

        for (const m of merges)
        {
            this.performMerge(m.a, m.b, m.tier);
        }
    }

    performMerge (fruitA, fruitB, tier)
    {
        const midX = (fruitA.x + fruitB.x) / 2;
        const midY = (fruitA.y + fruitB.y) / 2;

        this.container.removeFruit(fruitA);
        this.container.removeFruit(fruitB);

        const nextTier = tier + 1;

        if (nextTier < FRUITS.length)
        {
            //  Spawn the next larger fruit tier at the collision midpoint
            const spec = FRUITS[nextTier];
            this.container.spawnFruit(midX, midY, nextTier, true);

            this.sparks.setParticleTint(spec.color);
            this.sparks.explode(10 + (nextTier * 2), midX, midY);

            this.showPopup(midX, midY, '+' + spec.points, spec.color);

            if (this.onScore)
            {
                this.onScore(spec.points);
            }
        }
        else
        {
            //  Two watermelons merge into a huge bonus burst and clear space in the bin!
            this.sparks.setParticleTint(0x38b000);
            this.sparks.explode(36, midX, midY);
            this.showPopup(midX, midY, '+500', 0x38b000);

            if (this.onScore)
            {
                this.onScore(500);
            }
        }
    }

    showPopup (x, y, label, tint)
    {
        const text = this.scene.add.bitmapText(x, y, 'arcade', label, 16)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(16);

        this.scene.tweens.add({
            targets: text,
            y: y - 40,
            alpha: 0,
            duration: 680,
            ease: 'Quad.easeOut',
            onComplete: () => text.destroy()
        });
    }
}
