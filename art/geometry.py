"""Small metric-mesh helpers for LUMEN's original Blender assets.

Positions and pivots are written in stage coordinates, +Y up, +Z to the rail.
The Blender file uses Z up. glTF converts back to the stage axes on export.
"""
from math import sin, cos, tau
import bpy
from mathutils import Vector

def blender(p):
    return p[0], -p[2], p[1]

def rgb(c):
    return ((c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, 1)

class Part:
    def __init__(self, name):
        self.name = name
        self.v, self.f, self.attr = [], [], []

    def ring(self, coords):
        start = len(self.v)
        self.v.extend(blender(p) for p in coords)
        return list(range(start, len(self.v)))

    def face(self, vertices, color, smooth=False):
        self.f.append(vertices)
        self.attr.append((rgb(color),smooth))

    def strip(self, a, b, color, smooth=False):
        for i, idx in enumerate(a):
            j=(i+1)%len(a)
            self.face([idx,a[j],b[j],b[i]],color,smooth)

    def loft(self, rings, color, smooth=False, caps=True):
        rim=None
        for i,p in enumerate(rings):
            row=self.ring(p)
            if i==0:
                if caps:self.face(row[::-1],color)
            else:self.strip(rim,row,color,smooth)
            rim=row
        if caps:self.face(rim,color)

    def box(self, p, dim, color, bevel=0):
        x,y,z=p
        w,h,d=[r*.5 for r in dim]
        if not bevel:
            self.loft([[(x+u*w,y+v*h,z+s*d) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                for s in [-1,1]],color)
            return
        b=min(bevel,w*.9,h*.9,d*.9)
        def rim(r,cut):
            a=w-cut
            e=h-cut
            t=b-cut*.65
            return [(x+u,y+v,z+r) for u,v in [(-a+t,-e),(a-t,-e),(a,-e+t),
                (a,e-t),(a-t,e),(-a+t,e),(-a,e-t),(-a,-e+t)]]
        self.loft([rim(-d,b),rim(-d+b,0),rim(d-b,0),rim(d,b)],color)

    def spin(self,p,outline,color,n=16,axis=2,smooth=True,caps=True):
        # A lathed part. Coordinates in outline are (axis offset, radius).
        def vertex(t,r,a):
            v=[0,0,0]
            v[axis]=t
            v[(axis+1)%3]=r*cos(a)
            v[(axis+2)%3]=r*sin(a)
            return [p[k]+v[k] for k in range(3)]
        self.loft([[vertex(t,r,j*tau/n) for j in range(n)]
                  for t,r in outline],color,smooth,caps)

    def tube(self, pts, radius, color, n=6, smooth=True):
        rows=[]
        pts=[Vector(p) for p in pts]
        for i,p in enumerate(pts):
            axis=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            ref=Vector((0,0,1)) if not rows and abs(axis.z)<.95 else Vector((0,1,0)) if not rows else v
            u=ref.cross(axis).normalized()
            v=axis.cross(u).normalized()
            rows.append([p+radius*(u*cos(tau*j/n)+v*sin(tau*j/n)) for j in range(n)])
        self.loft(rows,color,smooth)

    def make(self,collection,material,pos=(0,0,0)):
        m=bpy.data.meshes.new(self.name)
        m.from_pydata(self.v, [], self.f)
        m.update()
        attr=m.color_attributes.new(name="Albedo", type='BYTE_COLOR',domain='CORNER')
        for f,(c,smooth) in zip(m.polygons,self.attr):
            f.use_smooth=smooth
            for idx in f.loop_indices:
                attr.data[idx].color_srgb=c
        m.color_attributes.active_color_index=0
        m.color_attributes.render_color_index=0
        m.materials.append(material)
        obj=bpy.data.objects.new(self.name,m)
        obj.location=blender(pos)
        collection.objects.link(obj)
        return obj
