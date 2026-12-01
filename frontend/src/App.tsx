import { Button } from "@/components/ui/button"

function App() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
      <h1 className="text-4xl font-bold">
        GrooveLog
      </h1>

      <p className="text-muted-foreground">
        Discover. Listen. Review. Collect.
      </p>

      <Button>
        Explore Albums
      </Button>
    </div>
  )
}

export default App