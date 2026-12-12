import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup } from "@mui/material";
import { useId, useState } from "react";
import { en } from "../../text/en";

/** Where a picture comes from: Mermaid's drawing of the generated source, or the editor's own canvas as laid out. */
export type PictureSource = "mermaid" | "canvas";

interface ExportImageDialogProps {
  readonly onSave: (source: PictureSource) => void;
  readonly onCopy: (source: PictureSource) => void;
  readonly onClose: () => void;
}

/** Asks which picture to make, then saves it as a PNG file or copies it to the clipboard. */
export function ExportImageDialog({ onSave, onCopy, onClose }: Readonly<ExportImageDialogProps>) {
  const [source, setSource] = useState<PictureSource>("mermaid");
  const labelId = useId();
  const text = en.exportImage;
  return (
    <Dialog open onClose={onClose} aria-label={text.title}>
      <DialogTitle>{text.title}</DialogTitle>
      <DialogContent>
        <FormControl>
          <FormLabel id={labelId}>{text.source}</FormLabel>
          <RadioGroup
            aria-labelledby={labelId}
            value={source}
            onChange={(event) => {
              setSource(event.target.value as PictureSource);
            }}
          >
            <FormControlLabel value="mermaid" control={<Radio />} label={`${text.mermaid}: ${text.mermaidHint}`} />
            <FormControlLabel value="canvas" control={<Radio />} label={`${text.canvas}: ${text.canvasHint}`} />
          </RadioGroup>
        </FormControl>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{en.properties.cancel}</Button>
        <Button
          onClick={() => {
            onCopy(source);
          }}
        >
          {text.copy}
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            onSave(source);
          }}
        >
          {text.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
