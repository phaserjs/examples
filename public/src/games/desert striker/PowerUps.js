//  PowerUps manages collectible drops spawned by defeated enemies and cleans
//  up any pickups that drift past the bottom edge of the screen.

export default class PowerUps extends Phaser.Physics.Arcade.Group
{
    constructor (world, scene)
    {
        super(world, scene);
    }

    maybeDrop (x, y, chance, playerNeedsShield)
    {
        if (Math.random() > chance)
        {
            return;
        }

        //  Bias toward shield pickups when the player is damaged
        const kind = (playerNeedsShield && Math.random() < 0.45) ? 'shield' : 'weapon';
        const pickup = this.create(x, y, 'powerUp');

        pickup.setScale(2);
        pickup.setDepth(4);
        pickup.setData('kind', kind);
        pickup.play(kind === 'weapon' ? 'powerWeapon' : 'powerShield');
        pickup.setVelocityY(95);
    }

    showPopup (x, y, label, tint)
    {
        const popup = this.scene.add.bitmapText(x, y, 'arcade', label, 12)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(20);

        this.scene.tweens.add({
            targets: popup,
            y: y - 30,
            alpha: 0,
            duration: 750,
            onComplete: () => popup.destroy()
        });
    }

    update ()
    {
        this.children.forEach((pickup) =>
        {
            if (pickup.active && pickup.y > 670)
            {
                pickup.destroy();
            }
        });
    }
}
