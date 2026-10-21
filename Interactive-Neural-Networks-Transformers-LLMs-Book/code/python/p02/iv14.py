"""IV14: reuse the actual IV09 manual NumPy engine, without a second backward pass."""
from iv09 import DEFAULT_IV09, derive_iv09
from layer_reference import run

DEFAULT_IV14 = dict(DEFAULT_IV09)


def derive_iv14(state):
    """Expose the complete manual record; optional Torch reports are separate data."""
    result = derive_iv09(state)
    if result["status"] == "defined":
        # Only explanatory provenance changes; no mathematical value is replaced.
        for step in result["steps"]:
            step["explanation"] = "IV-14 manual calculation, reused unchanged from IV-09. " + step["explanation"]
        for item in result["tensors"]:
            item["provenance"] = "IV-14 manual record; unchanged IV-09 mathematics. " + item["provenance"]
    return result


if __name__ == "__main__":
    run(derive_iv14, DEFAULT_IV14)
