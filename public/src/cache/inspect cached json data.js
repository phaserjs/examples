class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.json('monstersData', 'assets/atlas/monsters.json');
        this.load.json('cardsData', 'assets/atlas/cards.json');
        this.load.json('uiData', 'assets/ui/dark-ui.json');
    }

    create ()
    {
        this.add.text(400, 30, 'Inspecting JSON Cache (cache.json.getKeys, exists, get)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const keys = this.cache.json.getKeys();

        const panel = this.add.rectangle(400, 310, 680, 400, 0x101c30, 0.94).setStrokeStyle(2, 0x55aaff);

        const lines = [
            `cache.json.getKeys() -> [ ${keys.join(', ')} ]`,
            `cache.json.exists('monstersData') -> ${this.cache.json.exists('monstersData')}`,
            `cache.json.exists('missingKey')   -> ${this.cache.json.exists('missingKey')}`,
            '',
            'Sample parsed entries from cached JSON files:'
        ];

        for (const key of keys)
        {
            const data = this.cache.json.get(key);
            const frames = data.textures ? data.textures[0].frames : (data.frames || []);
            const sample = Array.isArray(frames)
                ? frames.slice(0, 4).map((f) => f.filename).join(', ')
                : Object.keys(frames).slice(0, 4).join(', ');
            lines.push(`  • ${key}: ${Array.isArray(frames) ? frames.length : Object.keys(frames).length} frames (${sample}...)`);
        }

        this.add.text(84, 136, lines.join('\n'), {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#cceeff',
            lineSpacing: 12,
            wordWrap: { width: 632 }
        });

        this.add.text(400, 555, 'Loaded JSON files remain parsed in this.cache.json across all Scenes until removed', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1220',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
