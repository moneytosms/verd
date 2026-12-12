package img

import (
	"image"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPlaceRegionTracksUploadScale(t *testing.T) {
	b := image.Rect(5, 3, 5125, 2051)
	s := PlaceRegion(123, b, image.Rect(1285, 515, 3845, 1539), 80, 16)
	if !strings.Contains(s, "i=123,p=1,x=640,y=256,w=1280,h=512,c=80,r=16,") {
		t.Fatal(s)
	}
}
func TestPreviewRejectsSymlink(t *testing.T) {
	link := filepath.Join(t.TempDir(), "preview")
	if err := os.Symlink(t.TempDir(), link); err != nil {
		t.Skip(err)
	}
	if _, err := PreviewURL(link, image.NewGray(image.Rect(0, 0, 1, 1))); err == nil {
		t.Fatal("accepted symlink")
	}
}
