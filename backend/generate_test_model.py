"""
Generate a small sample PyTorch model for testing the optimizer.
Run: python generate_test_model.py
Creates: test_model.pt and test_model.onnx
"""
import torch
import torch.nn as nn


class SmallResNet(nn.Module):
    """Tiny ResNet-style model for testing precision optimization."""

    def __init__(self, num_classes=10):
        super().__init__()
        self.conv1 = nn.Conv2d(3, 64, 3, padding=1, bias=False)
        self.bn1 = nn.BatchNorm2d(64)
        self.relu = nn.ReLU(inplace=True)
        self.maxpool = nn.MaxPool2d(2)

        self.layer1 = nn.Sequential(
            nn.Conv2d(64, 64, 3, padding=1, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.Conv2d(64, 64, 3, padding=1, bias=False),
            nn.BatchNorm2d(64),
        )

        self.layer2 = nn.Sequential(
            nn.Conv2d(64, 128, 3, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(128),
            nn.ReLU(inplace=True),
            nn.Conv2d(128, 128, 3, padding=1, bias=False),
            nn.BatchNorm2d(128),
        )

        self.layer3 = nn.Sequential(
            nn.Conv2d(128, 256, 3, stride=2, padding=1, bias=False),
            nn.BatchNorm2d(256),
            nn.ReLU(inplace=True),
            nn.Conv2d(256, 256, 3, padding=1, bias=False),
            nn.BatchNorm2d(256),
        )

        self.avgpool = nn.AdaptiveAvgPool2d(1)
        self.fc = nn.Linear(256, num_classes)

    def forward(self, x):
        x = self.maxpool(self.relu(self.bn1(self.conv1(x))))
        x = self.relu(self.layer1(x) + x[:, :, ::1, ::1])
        x = self.relu(self.layer2(x))
        x = self.relu(self.layer3(x))
        x = self.avgpool(x)
        x = x.flatten(1)
        return self.fc(x)


if __name__ == "__main__":
    torch.manual_seed(42)
    model = SmallResNet(num_classes=10)
    model.eval()

    # Save as .pt
    torch.save(model, "test_model.pt")
    print("Saved test_model.pt")

    # Export as .onnx
    dummy = torch.randn(1, 3, 32, 32)
    torch.onnx.export(
        model,
        dummy,
        "test_model.onnx",
        input_names=["input"],
        output_names=["output"],
        dynamic_axes={"input": {0: "batch_size"}},
        opset_version=17,
    )
    print("Saved test_model.onnx")
    print(f"   Parameters: {sum(p.numel() for p in model.parameters()):,}")
