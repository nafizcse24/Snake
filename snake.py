import pygame,sys,random,os
from pygame.math import Vector2

cell_size = 64
cell_number = 16

def wrap_delta(delta, max_val=cell_number):
	if delta > max_val / 2: return delta - max_val
	if delta < -max_val / 2: return delta + max_val
	return delta

def find_sound_file(keywords, default=None):
	sdir = 'Sound'
	if os.path.exists(sdir):
		for fname in sorted(os.listdir(sdir)):
			for kw in keywords:
				if kw in fname.lower() and fname.lower().endswith(('.wav', '.mp3', '.ogg')):
					return os.path.join(sdir, fname)
	return default

class SNAKE:
	def __init__(self):
		self.body = [Vector2(5,8),Vector2(4,8),Vector2(3,8)]
		self.direction = Vector2(0,0)
		self.new_block = False

		def load_sprite(path):
			img = pygame.image.load(path).convert_alpha()
			return pygame.transform.smoothscale(img, (cell_size, cell_size))

		self.head_up = load_sprite('Graphics/head_up.png')
		self.head_down = load_sprite('Graphics/head_down.png')
		self.head_right = load_sprite('Graphics/head_right.png')
		self.head_left = load_sprite('Graphics/head_left.png')
		
		self.tail_up = load_sprite('Graphics/tail_up.png')
		self.tail_down = load_sprite('Graphics/tail_down.png')
		self.tail_right = load_sprite('Graphics/tail_right.png')
		self.tail_left = load_sprite('Graphics/tail_left.png')

		self.body_vertical = load_sprite('Graphics/body_vertical.png')
		self.body_horizontal = load_sprite('Graphics/body_horizontal.png')

		self.body_tr = load_sprite('Graphics/body_tr.png')
		self.body_tl = load_sprite('Graphics/body_tl.png')
		self.body_br = load_sprite('Graphics/body_br.png')
		self.body_bl = load_sprite('Graphics/body_bl.png')
		
		eat_path = find_sound_file(['eat', 'crunch', 'dot'], 'Sound/crunch.wav')
		self.crunch_sound = pygame.mixer.Sound(eat_path)
		gameover_path = find_sound_file(['gameover', 'die', 'fail', 'crash', 'over'], None)
		self.gameover_sound = pygame.mixer.Sound(gameover_path) if gameover_path else None

	def play_game_over_sound(self):
		if self.gameover_sound:
			self.gameover_sound.play()

	def draw_snake(self):
		self.update_head_graphics()
		self.update_tail_graphics()

		for index,block in enumerate(self.body):
			x_pos = int(block.x * cell_size)
			y_pos = int(block.y * cell_size)
			block_rect = pygame.Rect(x_pos,y_pos,cell_size,cell_size)

			if index == 0:
				screen.blit(self.head,block_rect)
			elif index == len(self.body) - 1:
				screen.blit(self.tail,block_rect)
			else:
				previous_block = Vector2(
					wrap_delta(self.body[index + 1].x - block.x, cell_number),
					wrap_delta(self.body[index + 1].y - block.y, cell_number)
				)
				next_block = Vector2(
					wrap_delta(self.body[index - 1].x - block.x, cell_number),
					wrap_delta(self.body[index - 1].y - block.y, cell_number)
				)
				if previous_block.x == next_block.x:
					screen.blit(self.body_vertical,block_rect)
				elif previous_block.y == next_block.y:
					screen.blit(self.body_horizontal,block_rect)
				else:
					if previous_block.x == -1 and next_block.y == -1 or previous_block.y == -1 and next_block.x == -1:
						screen.blit(self.body_tl,block_rect)
					elif previous_block.x == -1 and next_block.y == 1 or previous_block.y == 1 and next_block.x == -1:
						screen.blit(self.body_bl,block_rect)
					elif previous_block.x == 1 and next_block.y == -1 or previous_block.y == -1 and next_block.x == 1:
						screen.blit(self.body_tr,block_rect)
					elif previous_block.x == 1 and next_block.y == 1 or previous_block.y == 1 and next_block.x == 1:
						screen.blit(self.body_br,block_rect)

	def update_head_graphics(self):
		head_relation = Vector2(
			wrap_delta(self.body[1].x - self.body[0].x, cell_number),
			wrap_delta(self.body[1].y - self.body[0].y, cell_number)
		)
		if head_relation == Vector2(1,0): self.head = self.head_left
		elif head_relation == Vector2(-1,0): self.head = self.head_right
		elif head_relation == Vector2(0,1): self.head = self.head_up
		elif head_relation == Vector2(0,-1): self.head = self.head_down

	def update_tail_graphics(self):
		tail_relation = Vector2(
			wrap_delta(self.body[-2].x - self.body[-1].x, cell_number),
			wrap_delta(self.body[-2].y - self.body[-1].y, cell_number)
		)
		if tail_relation == Vector2(1,0): self.tail = self.tail_left
		elif tail_relation == Vector2(-1,0): self.tail = self.tail_right
		elif tail_relation == Vector2(0,1): self.tail = self.tail_up
		elif tail_relation == Vector2(0,-1): self.tail = self.tail_down

	def move_snake(self):
		if self.direction == Vector2(0,0): return
		raw_head = self.body[0] + self.direction
		new_head = Vector2(raw_head.x % cell_number, raw_head.y % cell_number)
		if self.new_block == True:
			body_copy = self.body[:]
			body_copy.insert(0, new_head)
			self.body = body_copy[:]
			self.new_block = False
		else:
			body_copy = self.body[:-1]
			body_copy.insert(0, new_head)
			self.body = body_copy[:]

	def add_block(self):
		self.new_block = True

	def play_crunch_sound(self):
		self.crunch_sound.play()

	def reset(self):
		self.body = [Vector2(5,8),Vector2(4,8),Vector2(3,8)]
		self.direction = Vector2(0,0)


class FRUIT:
	def __init__(self):
		self.current_image = apple
		self.randomize()

	def draw_fruit(self):
		fruit_rect = self.current_image.get_rect(center = (int((self.pos.x + 0.5) * cell_size), int((self.pos.y + 0.5) * cell_size)))
		screen.blit(self.current_image,fruit_rect)

	def randomize(self):
		self.x = random.randint(0,cell_number - 1)
		self.y = random.randint(0,cell_number - 1)
		self.pos = Vector2(self.x,self.y)
		if target_images:
			self.current_image = random.choice(target_images)
		else:
			self.current_image = apple

class SPECIAL_DOT:
	def __init__(self):
		self.pos = Vector2(-1, -1)
		self.active = False
		self.lifetime = 0
		self.max_lifetime = 60
		self.current_image = special_dot_images[0] if special_dot_images else apple

	def spawn(self, snake_body, fruit_pos):
		valid = False
		attempts = 0
		while not valid and attempts < 1000:
			attempts += 1
			rx = random.randint(0, cell_number - 1)
			ry = random.randint(0, cell_number - 1)
			pos = Vector2(rx, ry)
			if pos not in snake_body and pos != fruit_pos:
				self.pos = pos
				valid = True
		self.active = True
		self.lifetime = self.max_lifetime

	def update(self):
		if not self.active: return
		self.lifetime -= 1
		if self.lifetime <= 0:
			self.reset()

	def reset(self):
		self.active = False
		self.pos = Vector2(-1, -1)

	def draw(self):
		if not self.active: return
		center_x = int((self.pos.x + 0.5) * cell_size)
		center_y = int((self.pos.y + 0.5) * cell_size)
		pygame.draw.circle(screen, (255, 215, 0), (center_x, center_y), cell_size // 2 + 2, 4)
		rect = self.current_image.get_rect(center = (center_x, center_y))
		screen.blit(self.current_image, rect)

class MAIN:
	def __init__(self):
		self.snake = SNAKE()
		self.fruit = FRUIT()
		self.special_dot = SPECIAL_DOT()
		self.bonus_score = 0
		self.dots_count = 0
		self.spawn_interval = random.randint(4, 6)

	def update(self):
		self.snake.move_snake()
		self.special_dot.update()
		if not self.special_dot.active and self.dots_count >= self.spawn_interval:
			self.special_dot.spawn(self.snake.body, self.fruit.pos)
			self.dots_count = 0
			self.spawn_interval = random.randint(4, 6)
		self.check_collision()
		self.check_fail()

	def draw_elements(self):
		self.draw_grass()
		self.fruit.draw_fruit()
		self.special_dot.draw()
		self.snake.draw_snake()
		self.draw_score()

	def check_collision(self):
		if self.special_dot.active and self.fruit.pos != self.special_dot.pos:
			if self.special_dot.pos == self.snake.body[0]:
				self.bonus_score += 5
				self.snake.add_block()
				self.snake.play_crunch_sound()
				self.special_dot.reset()
				self.dots_count = 0
				self.spawn_interval = random.randint(4, 6)

		if self.fruit.pos == self.snake.body[0]:
			self.dots_count += 1
			self.fruit.randomize()
			self.snake.add_block()
			self.snake.play_crunch_sound()

		for block in self.snake.body[1:]:
			if block == self.fruit.pos:
				self.fruit.randomize()
			if self.special_dot.active and block == self.special_dot.pos:
				self.special_dot.spawn(self.snake.body, self.fruit.pos)

	def check_fail(self):
		for block in self.snake.body[1:]:
			if block == self.snake.body[0]:
				self.game_over()
		
	def game_over(self):
		self.snake.play_game_over_sound()
		self.bonus_score = 0
		self.dots_count = 0
		self.special_dot.reset()
		self.snake.reset()

	def draw_grass(self):
		grass_color = (167,209,61)
		for row in range(cell_number):
			if row % 2 == 0: 
				for col in range(cell_number):
					if col % 2 == 0:
						grass_rect = pygame.Rect(col * cell_size,row * cell_size,cell_size,cell_size)
						pygame.draw.rect(screen,grass_color,grass_rect)
			else:
				for col in range(cell_number):
					if col % 2 != 0:
						grass_rect = pygame.Rect(col * cell_size,row * cell_size,cell_size,cell_size)
						pygame.draw.rect(screen,grass_color,grass_rect)			

	def draw_score(self):
		score_text = str(len(self.snake.body) - 3 + self.bonus_score)
		score_surface = game_font.render(score_text,True,(56,74,12))
		score_x = int(cell_size * cell_number - 80)
		score_y = int(cell_size * cell_number - 50)
		score_rect = score_surface.get_rect(center = (score_x,score_y))
		apple_rect = self.fruit.current_image.get_rect(midright = (score_rect.left,score_rect.centery))
		bg_rect = pygame.Rect(apple_rect.left,apple_rect.top,apple_rect.width + score_rect.width + 8,apple_rect.height)

		pygame.draw.rect(screen,(167,209,61),bg_rect)
		screen.blit(score_surface,score_rect)
		screen.blit(self.fruit.current_image,apple_rect)
		pygame.draw.rect(screen,(56,74,12),bg_rect,2)

pygame.mixer.pre_init(44100,-16,2,512)
pygame.init()
screen = pygame.display.set_mode((cell_number * cell_size,cell_number * cell_size))
clock = pygame.time.Clock()
apple = pygame.transform.smoothscale(pygame.image.load('Graphics/apple.png').convert_alpha(), (cell_size, cell_size))
game_font = pygame.font.Font('Font/PoetsenOne-Regular.ttf', 30)

target_images = []
targets_dir = 'Targets'
if os.path.exists(targets_dir):
	for fname in sorted(os.listdir(targets_dir)):
		if fname.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')) and 'special_dot' not in fname.lower():
			try:
				t_path = os.path.join(targets_dir, fname)
				raw = pygame.image.load(t_path).convert_alpha()
				min_dim = min(raw.get_width(), raw.get_height())
				crop_rect = pygame.Rect((raw.get_width() - min_dim)//2, (raw.get_height() - min_dim)//2, min_dim, min_dim)
				square_surf = pygame.Surface((min_dim, min_dim), pygame.SRCALPHA)
				square_surf.blit(raw, (0, 0), crop_rect)
				target_images.append(pygame.transform.smoothscale(square_surf, (68, 68)))
			except Exception:
				pass

special_dot_images = []
for sdir in ['special_dot', 'Targets']:
	if os.path.exists(sdir):
		for fname in sorted(os.listdir(sdir)):
			if 'special_dot' in fname.lower() and fname.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
				try:
					t_path = os.path.join(sdir, fname)
					raw = pygame.image.load(t_path).convert_alpha()
					min_dim = min(raw.get_width(), raw.get_height())
					crop_rect = pygame.Rect((raw.get_width() - min_dim)//2, (raw.get_height() - min_dim)//2, min_dim, min_dim)
					square_surf = pygame.Surface((min_dim, min_dim), pygame.SRCALPHA)
					square_surf.blit(raw, (0, 0), crop_rect)
					special_dot_images.append(pygame.transform.smoothscale(square_surf, (68, 68)))
					break
				except Exception:
					pass
		if special_dot_images:
			break

SCREEN_UPDATE = pygame.USEREVENT
pygame.time.set_timer(SCREEN_UPDATE,150)

main_game = MAIN()

while True:
	for event in pygame.event.get():
		if event.type == pygame.QUIT:
			pygame.quit()
			sys.exit()
		if event.type == SCREEN_UPDATE:
			main_game.update()
		if event.type == pygame.KEYDOWN:
			if event.key == pygame.K_UP:
				if main_game.snake.direction.y != 1:
					main_game.snake.direction = Vector2(0,-1)
			if event.key == pygame.K_RIGHT:
				if main_game.snake.direction.x != -1:
					main_game.snake.direction = Vector2(1,0)
			if event.key == pygame.K_DOWN:
				if main_game.snake.direction.y != -1:
					main_game.snake.direction = Vector2(0,1)
			if event.key == pygame.K_LEFT:
				if main_game.snake.direction.x != 1:
					main_game.snake.direction = Vector2(-1,0)

	screen.fill((175,215,70))
	main_game.draw_elements()
	pygame.display.update()
	clock.tick(60)