from manim import Scene, Circle, FadeIn, RED


class InstallationCheck(Scene):
    def construct(self):
        circle = Circle(color=RED)
        self.play(FadeIn(circle), run_time=0.5)
        self.wait(0.5)
