"""Convert a bounded local PDF into Markdown. Never accept a URL."""
import sys
from pathlib import Path
from docling.document_converter import DocumentConverter
from docling.datamodel.base_models import InputFormat, ConversionStatus

path = Path(sys.argv[1])
if not path.is_file() or path.suffix != ".pdf":
    raise SystemExit("Expected local PDF")
converter = DocumentConverter(allowed_formats=[InputFormat.PDF])
result = converter.convert(path, max_num_pages=25, max_file_size=2 * 1024 * 1024)
if result.status != ConversionStatus.SUCCESS:
    raise SystemExit("Conversion incomplete")
text = result.document.export_to_markdown()
if len(text.strip()) < 40 or len(text) > 12000:
    raise SystemExit("Extracted text must be 40–12000 characters; split large PDFs")
sys.stdout.write(text)
