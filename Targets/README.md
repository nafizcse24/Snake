# 👤 Human Target Pictures

You can drop your human pictures (JPEG, PNG, WEBP, etc.) into this folder or the `Graphics/` folder.

### How to activate your pictures in code:

Open [`game.js`](file:///Users/mdnafiziqbal/mac_stroage/GAME/Snake/game.js#L58-L70) and add your image paths to `HUMAN_TARGET_PATHS`:

```javascript
const HUMAN_TARGET_PATHS = [
  'Targets/person1.jpg',
  'Targets/person2.png',
  'Targets/friend.webp'
];
```

The game will automatically:
1. Load and square-crop your human pictures into circular portrait badges.
2. Apply the 2.5D ambient drop shadow and glowing border ring.
3. Pick a **random human picture** from your list every time the target spawns on the board!
4. Display the active target picture in the in-canvas score box.
