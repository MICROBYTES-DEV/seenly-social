package main
import "fmt"
func test() (string, error) { return "", nil }
func main() {
  _, err := test()
  _, err = test()
  fmt.Println(err)
}
