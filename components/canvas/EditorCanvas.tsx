'use client';

import React, { useRef, useEffect, forwardRef, useState } from 'react';
import { Stage, Layer, Image as KonvaImage, Text, Transformer } from 'react-konva';
import useImage from 'use-image';

// URLImage Component for loading external images
const URLImage = ({ src, ...props }: any) => {
    const [image] = useImage(src, 'anonymous');
    return <KonvaImage image={image} {...props} />;
};

const FONTS = [
    'Space Grotesk',
    'Inter',
    'Arial',
    'Georgia',
    'Times New Roman',
    'Courier New',
    'Verdana',
    'Comic Sans MS',
    'Impact',
    'Trebuchet MS',
];

const COLORS = [
    '#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff',
    '#ffff00', '#ff00ff', '#00ffff', '#ff6600', '#9933ff',
    '#ff3333', '#33ff33', '#3333ff', '#ffcc00', '#ff33cc',
    '#00ffcc', '#cccccc', '#666666', '#ff9900', '#99ff00'
];

const EditorCanvas = forwardRef(function EditorCanvas({
    elements,
    setElements,
    selectedId,
    selectElement,
    onTextEdit,
    onUndo,
    onRedo
}: {
    elements: any[],
    setElements: (e: any[]) => void,
    selectedId: string | null,
    selectElement: (id: string | null) => void,
    onTextEdit?: (id: string, text: string) => void,
    onUndo?: () => void,
    onRedo?: () => void
}, stageRef: any) {
    const transformRef = useRef<any>(null);

    // Handle selection (click on stage deselects)
    const checkDeselect = (e: any) => {
        const clickedOnEmpty = e.target === e.target.getStage();
        if (clickedOnEmpty) {
            selectElement(null);
        }
    };

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Delete key
            if (e.key === 'Delete' && selectedId) {
                e.preventDefault();
                const nextElements = elements.filter(el => el.id !== selectedId);
                setElements(nextElements);
                selectElement(null);
            }
            // Ctrl+Z (Undo)
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                onUndo?.();
            }
            // Ctrl+Y (Redo)
            if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                onRedo?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [elements, selectedId, setElements, selectElement, onUndo, onRedo]);

    // Update element after drag/transform
    const handleChange = (id: string, newAttrs: any) => {
        const nextElements = elements.map((el) => {
            if (el.id === id) {
                return { ...el, ...newAttrs };
            }
            return el;
        });
        setElements(nextElements);
    };

    return (
        <Stage
            width={800}
            height={450}
            onMouseDown={checkDeselect}
            onTouchStart={checkDeselect}
            ref={stageRef}
            className="bg-black"
        >
            <Layer>
                {/* Render Elements */}
                {elements.map((el, i) => {
                    if (el.type === 'text') {
                        return (
                            <TextElement
                                key={el.id}
                                shapeProps={el}
                                isSelected={el.id === selectedId}
                                onSelect={() => selectElement(el.id)}
                                onChange={(newAttrs: any) => handleChange(el.id, newAttrs)}
                                onTextEdit={onTextEdit}
                            />
                        );
                    }
                    if (el.type === 'image') {
                        return (
                            <ImageElement
                                key={el.id}
                                shapeProps={el}
                                isSelected={el.id === selectedId}
                                onSelect={() => selectElement(el.id)}
                                onChange={(newAttrs: any) => handleChange(el.id, newAttrs)}
                            />
                        );
                    }
                    if (el.type === 'visualizer') {
                        return (
                            <VisualizerElement
                                key={el.id}
                                shapeProps={el}
                                isSelected={el.id === selectedId}
                                onSelect={() => selectElement(el.id)}
                                onChange={(newAttrs: any) => handleChange(el.id, newAttrs)}
                            />
                        );
                    }
                    return null;
                })}
            </Layer>
        </Stage>
    );
});

export default EditorCanvas;

// Editable Text Component
const TextElement = ({ shapeProps, isSelected, isEditing, onSelect, onChange, onTextEdit, onStartEdit, onEndEdit }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected) {
            trRef.current?.nodes([shapeRef.current]);
            trRef.current?.getLayer().batchDraw();
        }
    }, [isSelected]);

    const handleDoubleClick = () => {
        if (!onTextEdit) return;

        const textNode = shapeRef.current;
        const stage = textNode.getStage();
        const textPosition = textNode.absolutePosition();

        // Create a textarea
        const textarea = document.createElement('textarea');
        document.body.appendChild(textarea);

        // Position it over the text
        const areaPosition = {
            x: stage.container().offsetLeft + textPosition.x,
            y: stage.container().offsetTop + textPosition.y,
        };

        textarea.value = textNode.text();
        textarea.style.position = 'absolute';
        textarea.style.top = areaPosition.y + 'px';
        textarea.style.left = areaPosition.x + 'px';
        textarea.style.width = textNode.width() + 'px';
        textarea.style.fontSize = textNode.fontSize() + 'px';
        textarea.style.fontFamily = textNode.fontFamily();
        textarea.style.border = '2px solid #8b5cf6';
        textarea.style.padding = '4px';
        textarea.style.margin = '0px';
        textarea.style.overflow = 'hidden';
        textarea.style.background = 'rgba(0, 0, 0, 0.9)';
        textarea.style.color = 'white';
        textarea.style.outline = 'none';
        textarea.style.resize = 'none';
        textarea.style.lineHeight = textNode.lineHeight();
        textarea.style.transformOrigin = 'left top';
        textarea.style.textAlign = textNode.align();
        textarea.style.zIndex = '1000';

        const rotation = textNode.rotation();
        let transform = '';
        if (rotation) {
            transform += 'rotateZ(' + rotation + 'deg)';
        }
        textarea.style.transform = transform;

        textarea.focus();
        textarea.select();

        textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                textarea.blur();
            }
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                textarea.blur();
            }
        });

        textarea.addEventListener('blur', () => {
            onTextEdit(shapeProps.id, textarea.value);
            document.body.removeChild(textarea);
        });
    };

    return (
        <React.Fragment>
            <Text
                onClick={onSelect}
                onTap={onSelect}
                onDblClick={handleDoubleClick}
                onDblTap={handleDoubleClick}
                ref={shapeRef}
                {...shapeProps}
                draggable
                onDragEnd={(e) => {
                    onChange({
                        x: e.target.x(),
                        y: e.target.y(),
                    });
                }}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    onChange({
                        x: node.x(),
                        y: node.y(),
                        width: Math.max(5, node.width() * scaleX),
                        rotation: node.rotation(),
                        fontSize: node.fontSize() * scaleY
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 5 || newBox.height < 5) {
                            return oldBox;
                        }
                        return newBox;
                    }}
                    enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right', 'middle-left', 'middle-right']}
                />
            )}
        </React.Fragment>
    );
};

// Transformable Image Component
const ImageElement = ({ shapeProps, isSelected, onSelect, onChange }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);
    const [image] = useImage(shapeProps.src, 'anonymous');

    useEffect(() => {
        if (isSelected) {
            trRef.current.nodes([shapeRef.current]);
            trRef.current.getLayer().batchDraw();
        }
    }, [isSelected]);

    return (
        <React.Fragment>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                image={image}
                ref={shapeRef}
                {...shapeProps}
                draggable
                onDragEnd={(e) => {
                    onChange({
                        x: e.target.x(),
                        y: e.target.y(),
                    });
                }}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    onChange({
                        x: node.x(),
                        y: node.y(),
                        width: Math.max(5, node.width() * scaleX),
                        height: Math.max(5, node.height() * scaleY),
                        rotation: node.rotation(),
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 5 || newBox.height < 5) return oldBox;
                        return newBox;
                    }}
                />
            )}
        </React.Fragment>
    );
};

// Audio Visualizer Component
const VisualizerElement = ({ shapeProps, isSelected, onSelect, onChange }: any) => {
    const shapeRef = useRef<any>(null);
    const trRef = useRef<any>(null);

    useEffect(() => {
        if (isSelected) {
            trRef.current?.nodes([shapeRef.current]);
            trRef.current?.getLayer().batchDraw();
        }
    }, [isSelected]);

    return (
        <React.Fragment>
            <KonvaImage
                onClick={onSelect}
                onTap={onSelect}
                ref={shapeRef}
                {...shapeProps}
                draggable
                onDragEnd={(e) => {
                    onChange({
                        x: e.target.x(),
                        y: e.target.y(),
                    });
                }}
                onTransformEnd={(e) => {
                    const node = shapeRef.current;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    onChange({
                        x: node.x(),
                        y: node.y(),
                        width: Math.max(5, node.width() * scaleX),
                        height: Math.max(5, node.height() * scaleY),
                        rotation: node.rotation(),
                    });
                }}
            />
            {isSelected && (
                <Transformer
                    ref={trRef}
                    boundBoxFunc={(oldBox, newBox) => {
                        if (newBox.width < 5 || newBox.height < 5) return oldBox;
                        return newBox;
                    }}
                />
            )}
        </React.Fragment>
    );
};
